package com.cinevault.backend.controller;

import com.cinevault.backend.dto.Dtos.*;
import com.cinevault.backend.security.UserPrincipal;
import com.cinevault.backend.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/bookings")
@Tag(name = "Customer Bookings", description = "Seat locking, idempotent payment confirmation, cancellation, and e-tickets")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/lock")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Lock selected seats for 7 minutes and create a PENDING booking")
    public BookingDto lockSeats(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody LockSeatsRequest req
    ) {
        return bookingService.lockSeats(principal.getId(), req);
    }

    @PostMapping("/{bookingId}/confirm")
    @Operation(summary = "Confirm payment (supports Idempotency-Key header) and mark seats BOOKED")
    public BookingDto confirmBooking(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long bookingId,
        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
        @RequestBody(required = false) ConfirmBookingRequest body
    ) {
        String outcome = body != null ? body.simulateOutcome() : "SUCCESS";
        return bookingService.confirmBooking(
            principal.getId(),
            principal.getRole(),
            bookingId,
            idempotencyKey,
            outcome
        );
    }

    @PostMapping("/{bookingId}/cancel")
    @Operation(summary = "Cancel a booking and release its seats back to AVAILABLE")
    public BookingDto cancelBooking(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long bookingId
    ) {
        return bookingService.cancelBooking(principal.getId(), principal.getRole(), bookingId);
    }

    @GetMapping("/my")
    @Operation(summary = "List bookings for the authenticated user")
    public List<BookingDto> getMyBookings(@AuthenticationPrincipal UserPrincipal principal) {
        return bookingService.getMyBookings(principal.getId());
    }

    @GetMapping("/{bookingId}/ticket")
    @Operation(summary = "Fetch e-ticket details and booking code")
    public BookingDto getTicket(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long bookingId
    ) {
        return bookingService.getTicket(principal.getId(), principal.getRole(), bookingId);
    }
}
