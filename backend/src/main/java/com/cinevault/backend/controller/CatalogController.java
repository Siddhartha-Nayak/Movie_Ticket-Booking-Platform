package com.cinevault.backend.controller;

import com.cinevault.backend.dto.Dtos.*;
import com.cinevault.backend.service.BookingService;
import com.cinevault.backend.service.CatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Public Catalog", description = "Browse cities, movies, theaters, showtimes, and live seat maps")
public class CatalogController {

    private final CatalogService catalogService;
    private final BookingService bookingService;

    public CatalogController(CatalogService catalogService, BookingService bookingService) {
        this.catalogService = catalogService;
        this.bookingService = bookingService;
    }

    @GetMapping("/cities")
    @Operation(summary = "List supported cities")
    public List<CityDto> getCities() {
        return catalogService.getCities();
    }

    @GetMapping("/theaters")
    @Operation(summary = "List theaters with their screens")
    public List<TheaterDto> getTheaters() {
        return catalogService.getTheaters();
    }

    @GetMapping("/movies")
    @Operation(summary = "List or filter movies")
    public List<MovieDto> getMovies(
        @RequestParam(required = false) Long cityId,
        @RequestParam(required = false) String genre,
        @RequestParam(required = false) String language,
        @RequestParam(required = false) String q
    ) {
        return catalogService.getMovies(cityId, genre, language, q);
    }

    @GetMapping("/movies/{movieId}")
    @Operation(summary = "Get movie details")
    public MovieDto getMovie(@PathVariable Long movieId) {
        return catalogService.getMovie(movieId);
    }

    @GetMapping("/movies/{movieId}/shows")
    @Operation(summary = "List showtimes for a movie filtered by city and date")
    public List<ShowDto> getMovieShows(
        @PathVariable Long movieId,
        @RequestParam(required = false) Long cityId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return catalogService.getMovieShows(movieId, cityId, date);
    }

    @GetMapping("/shows/{showId}/seats")
    @Operation(summary = "Get live seat availability and pricing for a show")
    public ShowSeatsResponse getShowSeats(@PathVariable Long showId) {
        return bookingService.getShowSeats(showId);
    }
}
