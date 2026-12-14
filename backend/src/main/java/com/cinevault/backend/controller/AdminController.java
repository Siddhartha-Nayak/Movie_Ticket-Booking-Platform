package com.cinevault.backend.controller;

import com.cinevault.backend.dto.Dtos.*;
import com.cinevault.backend.service.BookingService;
import com.cinevault.backend.service.CatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin Operations", description = "Protected ADMIN endpoints for managing movies, theaters, screens, shows, and revenue")
public class AdminController {

    private final CatalogService catalogService;
    private final BookingService bookingService;

    public AdminController(CatalogService catalogService, BookingService bookingService) {
        this.catalogService = catalogService;
        this.bookingService = bookingService;
    }

    @PostMapping("/movies")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new movie")
    public MovieDto createMovie(@Valid @RequestBody MovieRequest req) {
        return catalogService.createMovie(req);
    }

    @PutMapping("/movies/{movieId}")
    @Operation(summary = "Update an existing movie")
    public MovieDto updateMovie(
        @PathVariable Long movieId,
        @Valid @RequestBody MovieRequest req
    ) {
        return catalogService.updateMovie(movieId, req);
    }

    @DeleteMapping("/movies/{movieId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a movie")
    public void deleteMovie(@PathVariable Long movieId) {
        catalogService.deleteMovie(movieId);
    }

    @PostMapping("/cities")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a new city")
    public CityDto createCity(@Valid @RequestBody CreateCityRequest req) {
        return catalogService.createCity(req);
    }

    @PostMapping("/theaters")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a theater in a city")
    public TheaterDto createTheater(@Valid @RequestBody CreateTheaterRequest req) {
        return catalogService.createTheater(req);
    }

    @DeleteMapping("/theaters/{theaterId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a theater")
    public void deleteTheater(@PathVariable Long theaterId) {
        catalogService.deleteTheater(theaterId);
    }

    @PostMapping("/theaters/{theaterId}/screens")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a screen and generate its seat layout")
    public ScreenDto createScreen(
        @PathVariable Long theaterId,
        @Valid @RequestBody CreateScreenRequest req
    ) {
        return catalogService.createScreen(theaterId, req);
    }

    @GetMapping("/shows")
    @Operation(summary = "List scheduled shows for admin console")
    public List<ShowDto> getAdminShows() {
        return catalogService.getAllShowsForAdmin();
    }

    @PostMapping("/shows")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Schedule a new show and initialize show seats")
    public ShowDto createShow(@Valid @RequestBody CreateShowRequest req) {
        return catalogService.createShow(req);
    }

    @DeleteMapping("/shows/{showId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a scheduled show")
    public void deleteShow(@PathVariable Long showId) {
        catalogService.deleteShow(showId);
    }

    @GetMapping("/bookings")
    @Operation(summary = "View all bookings and revenue summary")
    public AdminBookingsResponse getAdminBookings() {
        return bookingService.getAdminBookingsReport();
    }
}
