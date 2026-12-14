package com.cinevault.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.cinevault.backend.dto.Dtos.*;
import com.cinevault.backend.entity.Enums.Role;
import com.cinevault.backend.entity.Show;
import com.cinevault.backend.entity.ShowSeat;
import com.cinevault.backend.exception.ApiException;
import com.cinevault.backend.repository.ShowRepository;
import com.cinevault.backend.repository.ShowSeatRepository;
import com.cinevault.backend.service.AuthService;
import com.cinevault.backend.service.BookingService;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;

@SpringBootTest
class BookingConcurrencyTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private ShowRepository showRepository;

    @Autowired
    private ShowSeatRepository showSeatRepository;

    @Test
    void concurrentSeatLock_allowsOnlyOneUserToWinTheSameSeat() throws Exception {
        AuthResponse userA = authService.register(
            new RegisterRequest("User A", "race-a@cinevault.com", "secret123")
        );
        AuthResponse userB = authService.register(
            new RegisterRequest("User B", "race-b@cinevault.com", "secret123")
        );

        Show show = showRepository.findAll().get(0);
        ShowSeat targetSeat = showSeatRepository.findByShowIdWithSeat(show.getId()).get(0);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();

        Callable<Void> taskA = () -> {
            ready.countDown();
            start.await();
            try {
                bookingService.lockSeats(
                    userA.user().id(),
                    new LockSeatsRequest(show.getId(), List.of(targetSeat.getId()))
                );
                successes.incrementAndGet();
            } catch (ApiException ex) {
                if (ex.getStatus() == HttpStatus.CONFLICT) conflicts.incrementAndGet();
            }
            return null;
        };

        Callable<Void> taskB = () -> {
            ready.countDown();
            start.await();
            try {
                bookingService.lockSeats(
                    userB.user().id(),
                    new LockSeatsRequest(show.getId(), List.of(targetSeat.getId()))
                );
                successes.incrementAndGet();
            } catch (ApiException ex) {
                if (ex.getStatus() == HttpStatus.CONFLICT) conflicts.incrementAndGet();
            }
            return null;
        };

        Future<Void> f1 = pool.submit(taskA);
        Future<Void> f2 = pool.submit(taskB);
        ready.await(5, TimeUnit.SECONDS);
        start.countDown();
        f1.get(10, TimeUnit.SECONDS);
        f2.get(10, TimeUnit.SECONDS);
        pool.shutdown();

        assertThat(successes.get()).isEqualTo(1);
        assertThat(conflicts.get()).isEqualTo(1);
    }

    @Test
    void idempotentConfirmAndCancelReleaseSeats() {
        AuthResponse user = authService.register(
            new RegisterRequest("Flow User", "flow@cinevault.com", "secret123")
        );

        Show show = showRepository.findAll().get(0);
        List<ShowSeat> seats = showSeatRepository.findByShowIdWithSeat(show.getId());
        ShowSeat seat = seats.get(seats.size() - 1);

        BookingDto locked = bookingService.lockSeats(
            user.user().id(),
            new LockSeatsRequest(show.getId(), List.of(seat.getId()))
        );
        assertThat(locked.status()).isEqualTo("PENDING");

        // Simulated payment failure preserves lock
        assertThatThrownBy(() -> bookingService.confirmBooking(
            user.user().id(),
            Role.CUSTOMER,
            locked.id(),
            "idem-fail-1",
            "FAILURE"
        ))
            .isInstanceOf(ApiException.class)
            .extracting(e -> ((ApiException) e).getStatus())
            .isEqualTo(HttpStatus.PAYMENT_REQUIRED);

        // Retry with new key succeeds and is idempotent
        BookingDto confirmed1 = bookingService.confirmBooking(
            user.user().id(),
            Role.CUSTOMER,
            locked.id(),
            "idem-ok-1",
            "SUCCESS"
        );
        BookingDto confirmed2 = bookingService.confirmBooking(
            user.user().id(),
            Role.CUSTOMER,
            locked.id(),
            "idem-ok-1",
            "SUCCESS"
        );
        assertThat(confirmed1.status()).isEqualTo("CONFIRMED");
        assertThat(confirmed2.paymentRef()).isEqualTo(confirmed1.paymentRef());

        // Cancel releases seat back to AVAILABLE
        BookingDto cancelled = bookingService.cancelBooking(
            user.user().id(),
            Role.CUSTOMER,
            locked.id()
        );
        assertThat(cancelled.status()).isEqualTo("CANCELLED");

        ShowSeat reloaded = showSeatRepository.findById(seat.getId()).orElseThrow();
        assertThat(reloaded.getStatus().name()).isEqualTo("AVAILABLE");
    }
}
