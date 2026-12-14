package com.cinevault.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class Dtos {
    private Dtos() {}

    // --- Auth ---
    public record RegisterRequest(
        @NotBlank String name,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6) String password
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record UserDto(Long id, String name, String email, String role, Instant createdAt) {}

    public record AuthResponse(String accessToken, String refreshToken, UserDto user) {}

    // --- Catalog ---
    public record CityDto(Long id, String name, String state) {}

    public record CreateCityRequest(@NotBlank String name, String state) {}

    public record ScreenDto(Long id, Long theaterId, String name, int totalRows, int totalCols) {}

    public record CreateScreenRequest(
        @NotBlank String name,
        @Min(3) @Max(20) int totalRows,
        @Min(4) @Max(24) int totalCols
    ) {}

    public record TheaterDto(
        Long id,
        Long cityId,
        String cityName,
        String name,
        String address,
        List<ScreenDto> screens
    ) {}

    public record CreateTheaterRequest(
        @NotNull Long cityId,
        @NotBlank String name,
        String address
    ) {}

    public record MovieDto(
        Long id,
        String title,
        String description,
        String language,
        String genre,
        int durationMins,
        LocalDate releaseDate,
        String posterUrl,
        String rating
    ) {}

    public record MovieRequest(
        @NotBlank String title,
        String description,
        @NotBlank String language,
        @NotBlank String genre,
        @Min(30) @Max(360) int durationMins,
        LocalDate releaseDate,
        String posterUrl,
        String rating
    ) {}

    public record ShowDto(
        Long id,
        Long movieId,
        String movieTitle,
        String movieLanguage,
        String movieRating,
        int movieDurationMins,
        Long screenId,
        String screenName,
        Long theaterId,
        String theaterName,
        String theaterAddress,
        Long cityId,
        String cityName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        String status,
        long availableSeats,
        long totalSeats
    ) {}

    public record CreateShowRequest(
        @NotNull Long movieId,
        @NotNull Long screenId,
        @NotNull LocalDateTime startTime
    ) {}

    public record ShowSeatDto(
        Long id,
        Long showId,
        Long seatId,
        String rowLabel,
        int seatNumber,
        String label,
        String tier,
        BigDecimal price,
        String status,
        Long lockedByUserId,
        Instant lockExpiresAt,
        Long bookingId
    ) {}

    public record ShowSeatsResponse(ShowDto show, List<ShowSeatDto> seats) {}

    // --- Bookings & Payments ---
    public record LockSeatsRequest(
        @NotNull Long showId,
        @NotEmpty List<Long> seatIds
    ) {}

    public record ConfirmBookingRequest(String simulateOutcome) {}

    public record BookingSeatDetail(Long id, String label, String tier, BigDecimal price) {}

    public record BookingDto(
        Long id,
        Long userId,
        String userName,
        String userEmail,
        Long showId,
        ShowDto show,
        List<Long> seatIds,
        List<String> seatLabels,
        List<BookingSeatDetail> seatDetails,
        BigDecimal totalAmount,
        String status,
        String bookingCode,
        Instant lockExpiresAt,
        String paymentRef,
        Instant createdAt,
        Instant confirmedAt,
        Instant cancelledAt
    ) {}

    public record AdminSummaryDto(
        long totalBookings,
        long confirmedBookings,
        long cancelledBookings,
        BigDecimal totalRevenue,
        long activeMovies,
        long activeShows
    ) {}

    public record AdminBookingsResponse(AdminSummaryDto summary, List<BookingDto> bookings) {}
}
