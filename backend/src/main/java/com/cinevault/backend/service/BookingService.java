package com.cinevault.backend.service;

import com.cinevault.backend.dto.Dtos.*;
import com.cinevault.backend.entity.*;
import com.cinevault.backend.entity.Enums.*;
import com.cinevault.backend.exception.ApiException;
import com.cinevault.backend.repository.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private final ShowRepository showRepository;
    private final ShowSeatRepository showSeatRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final MovieRepository movieRepository;
    private final CatalogService catalogService;
    private final int holdDurationMinutes;
    private final int maxSeatsPerBooking;

    public BookingService(
        ShowRepository showRepository,
        ShowSeatRepository showSeatRepository,
        BookingRepository bookingRepository,
        PaymentRepository paymentRepository,
        UserRepository userRepository,
        MovieRepository movieRepository,
        CatalogService catalogService,
        @Value("${app.booking.hold-duration-minutes:7}") int holdDurationMinutes,
        @Value("${app.booking.max-seats-per-booking:8}") int maxSeatsPerBooking
    ) {
        this.showRepository = showRepository;
        this.showSeatRepository = showSeatRepository;
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.movieRepository = movieRepository;
        this.catalogService = catalogService;
        this.holdDurationMinutes = holdDurationMinutes;
        this.maxSeatsPerBooking = maxSeatsPerBooking;
    }

    @Transactional
    public ShowSeatsResponse getShowSeats(Long showId) {
        releaseExpiredLocks();
        Show show = showRepository.findById(showId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Show not found"));
        List<ShowSeatDto> seats = showSeatRepository.findByShowIdWithSeat(showId).stream()
            .map(this::toShowSeatDto)
            .toList();
        return new ShowSeatsResponse(catalogService.toShowDto(show), seats);
    }

    /**
     * Acquires PostgreSQL row-level pessimistic locks (SELECT ... FOR UPDATE)
     * in deterministic seat ID order to prevent both double-booking and deadlocks.
     */
    @Transactional
    public BookingDto lockSeats(Long userId, LockSeatsRequest req) {
        List<Long> uniqueSortedIds = req.seatIds().stream().distinct().sorted().toList();
        if (uniqueSortedIds.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select at least one seat");
        }
        if (uniqueSortedIds.size() > maxSeatsPerBooking) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Maximum " + maxSeatsPerBooking + " seats allowed per booking"
            );
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found"));
        Show show = showRepository.findById(req.showId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Show not found"));

        List<ShowSeat> lockedRows = showSeatRepository.findForUpdateByShowIdAndIds(
            req.showId(),
            uniqueSortedIds
        );
        if (lockedRows.size() != uniqueSortedIds.size()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "One or more selected seats do not exist");
        }

        Instant now = Instant.now();
        List<String> unavailableLabels = new ArrayList<>();
        for (ShowSeat ss : lockedRows) {
            // Lazy expiry check on the locked row
            if (ss.getStatus() == SeatStatus.LOCKED
                && ss.getLockExpiresAt() != null
                && !ss.getLockExpiresAt().isAfter(now)) {
                releaseSingleSeat(ss);
            }
            boolean availableForUser = ss.getStatus() == SeatStatus.AVAILABLE
                || (ss.getStatus() == SeatStatus.LOCKED && userId.equals(ss.getLockedByUserId()));
            if (!availableForUser) {
                unavailableLabels.add(ss.getSeat().getLabel());
            }
        }

        if (!unavailableLabels.isEmpty()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Seat(s) " + String.join(", ", unavailableLabels) + " are no longer available"
            );
        }

        BigDecimal totalAmount = lockedRows.stream()
            .map(ShowSeat::getPrice)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Instant expiresAt = now.plus(holdDurationMinutes, ChronoUnit.MINUTES);
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setShow(show);
        booking.setTotalAmount(totalAmount);
        booking.setStatus(BookingStatus.PENDING);
        booking.setLockExpiresAt(expiresAt);
        booking.setBookingCode(generateBookingCode());
        booking = bookingRepository.save(booking);

        for (ShowSeat ss : lockedRows) {
            ss.setStatus(SeatStatus.LOCKED);
            ss.setLockedByUserId(userId);
            ss.setLockExpiresAt(expiresAt);
            ss.setBooking(booking);
        }
        showSeatRepository.saveAll(lockedRows);

        return toBookingDto(booking, lockedRows);
    }

    @Transactional
    public BookingDto confirmBooking(
        Long userId,
        Role role,
        Long bookingId,
        String idempotencyKey,
        String simulateOutcome
    ) {
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            Optional<Payment> existing = paymentRepository.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent() && existing.get().getStatus() == PaymentStatus.SUCCESS) {
                Booking b = existing.get().getBooking();
                return toBookingDto(b, showSeatRepository.findByBookingIdWithSeat(b.getId()));
            }
        }

        Booking booking = bookingRepository.findByIdEnriched(bookingId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (!booking.getUser().getId().equals(userId) && role != Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not allowed to confirm this booking");
        }

        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            return toBookingDto(booking, showSeatRepository.findByBookingIdWithSeat(bookingId));
        }

        Instant now = Instant.now();
        if (booking.getStatus() == BookingStatus.CANCELLED
            || booking.getStatus() == BookingStatus.EXPIRED
            || (booking.getLockExpiresAt() != null && booking.getLockExpiresAt().isBefore(now))) {
            releaseExpiredLocks();
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Seat hold expired or booking was cancelled. Please select seats again."
            );
        }

        String key = (idempotencyKey != null && !idempotencyKey.isBlank())
            ? idempotencyKey
            : "auto-" + UUID.randomUUID();

        if ("FAILURE".equalsIgnoreCase(simulateOutcome)) {
            Payment failed = new Payment();
            failed.setBooking(booking);
            failed.setIdempotencyKey(key);
            failed.setAmount(booking.getTotalAmount());
            failed.setStatus(PaymentStatus.FAILED);
            failed.setProviderRef("SIM-FAIL-" + System.currentTimeMillis());
            paymentRepository.save(failed);
            throw new ApiException(
                HttpStatus.PAYMENT_REQUIRED,
                "Payment declined. Your seats remain held until the timer expires — please retry."
            );
        }

        List<ShowSeat> seats = showSeatRepository.findByBookingIdWithSeat(bookingId);
        List<Long> seatIds = seats.stream().map(ShowSeat::getId).sorted().toList();
        List<ShowSeat> lockedSeats = showSeatRepository.findForUpdateByShowIdAndIds(
            booking.getShow().getId(),
            seatIds
        );

        for (ShowSeat ss : lockedSeats) {
            ss.setStatus(SeatStatus.BOOKED);
            ss.setLockExpiresAt(null);
            ss.setBooking(booking);
        }
        showSeatRepository.saveAll(lockedSeats);

        String paymentRef = "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setConfirmedAt(now);
        booking.setPaymentRef(paymentRef);
        booking = bookingRepository.save(booking);

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setIdempotencyKey(key);
        payment.setAmount(booking.getTotalAmount());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setProviderRef(paymentRef);
        paymentRepository.save(payment);

        return toBookingDto(booking, lockedSeats);
    }

    @Transactional
    public BookingDto cancelBooking(Long userId, Role role, Long bookingId) {
        Booking booking = bookingRepository.findByIdEnriched(bookingId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (!booking.getUser().getId().equals(userId) && role != Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not allowed to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            return toBookingDto(booking, List.of());
        }

        List<ShowSeat> seats = showSeatRepository.findByBookingIdWithSeat(bookingId);
        for (ShowSeat ss : seats) {
            ss.setStatus(SeatStatus.AVAILABLE);
            ss.setLockedByUserId(null);
            ss.setLockExpiresAt(null);
            ss.setBooking(null);
        }
        showSeatRepository.saveAll(seats);

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(Instant.now());
        booking = bookingRepository.save(booking);
        return toBookingDto(booking, List.of());
    }

    @Transactional
    public List<BookingDto> getMyBookings(Long userId) {
        releaseExpiredLocks();
        return bookingRepository.findByUserIdEnriched(userId).stream()
            .map(b -> toBookingDto(b, showSeatRepository.findByBookingIdWithSeat(b.getId())))
            .toList();
    }

    @Transactional
    public BookingDto getTicket(Long userId, Role role, Long bookingId) {
        releaseExpiredLocks();
        Booking booking = bookingRepository.findByIdEnriched(bookingId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!booking.getUser().getId().equals(userId) && role != Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not allowed to view this ticket");
        }
        return toBookingDto(booking, showSeatRepository.findByBookingIdWithSeat(bookingId));
    }

    @Transactional
    public AdminBookingsResponse getAdminBookingsReport() {
        releaseExpiredLocks();
        List<Booking> all = bookingRepository.findAllEnrichedOrderByCreatedAtDesc();
        List<BookingDto> dtos = all.stream()
            .map(b -> toBookingDto(b, showSeatRepository.findByBookingIdWithSeat(b.getId())))
            .toList();

        long confirmed = all.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED).count();
        long cancelled = all.stream().filter(b -> b.getStatus() == BookingStatus.CANCELLED).count();
        BigDecimal revenue = all.stream()
            .filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
            .map(Booking::getTotalAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        AdminSummaryDto summary = new AdminSummaryDto(
            all.size(),
            confirmed,
            cancelled,
            revenue,
            movieRepository.count(),
            showRepository.count()
        );
        return new AdminBookingsResponse(summary, dtos);
    }

    @Scheduled(fixedDelayString = "${app.booking.expiry-sweep-ms:30000}")
    @Transactional
    public void releaseExpiredLocks() {
        List<ShowSeat> expiredSeats = showSeatRepository.findExpiredLocks(
            SeatStatus.LOCKED,
            Instant.now()
        );
        if (expiredSeats.isEmpty()) return;

        Set<Booking> expiredBookings = new HashSet<>();
        for (ShowSeat ss : expiredSeats) {
            if (ss.getBooking() != null && ss.getBooking().getStatus() == BookingStatus.PENDING) {
                expiredBookings.add(ss.getBooking());
            }
            releaseSingleSeat(ss);
        }
        showSeatRepository.saveAll(expiredSeats);

        for (Booking b : expiredBookings) {
            b.setStatus(BookingStatus.EXPIRED);
        }
        bookingRepository.saveAll(expiredBookings);
    }

    private void releaseSingleSeat(ShowSeat ss) {
        ss.setStatus(SeatStatus.AVAILABLE);
        ss.setLockedByUserId(null);
        ss.setLockExpiresAt(null);
        ss.setBooking(null);
    }

    private String generateBookingCode() {
        String rand = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "CV-" + rand;
    }

    private ShowSeatDto toShowSeatDto(ShowSeat ss) {
        Seat s = ss.getSeat();
        return new ShowSeatDto(
            ss.getId(),
            ss.getShow().getId(),
            s.getId(),
            s.getRowLabel(),
            s.getSeatNumber(),
            s.getLabel(),
            s.getTier().name(),
            ss.getPrice(),
            ss.getStatus().name(),
            ss.getLockedByUserId(),
            ss.getLockExpiresAt(),
            ss.getBooking() != null ? ss.getBooking().getId() : null
        );
    }

    private BookingDto toBookingDto(Booking b, List<ShowSeat> seats) {
        List<Long> seatIds = seats.stream().map(ShowSeat::getId).toList();
        List<String> labels = seats.stream().map(ss -> ss.getSeat().getLabel()).toList();
        List<BookingSeatDetail> details = seats.stream()
            .map(ss -> new BookingSeatDetail(
                ss.getId(),
                ss.getSeat().getLabel(),
                ss.getSeat().getTier().name(),
                ss.getPrice()
            ))
            .toList();

        return new BookingDto(
            b.getId(),
            b.getUser().getId(),
            b.getUser().getName(),
            b.getUser().getEmail(),
            b.getShow().getId(),
            catalogService.toShowDto(b.getShow()),
            seatIds,
            labels,
            details,
            b.getTotalAmount(),
            b.getStatus().name(),
            b.getBookingCode(),
            b.getLockExpiresAt(),
            b.getPaymentRef(),
            b.getCreatedAt(),
            b.getConfirmedAt(),
            b.getCancelledAt()
        );
    }
}
