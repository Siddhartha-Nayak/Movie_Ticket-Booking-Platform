package com.cinevault.backend.service;

import com.cinevault.backend.dto.Dtos.*;
import com.cinevault.backend.entity.*;
import com.cinevault.backend.entity.Enums.SeatStatus;
import com.cinevault.backend.entity.Enums.SeatTier;
import com.cinevault.backend.entity.Enums.ShowStatus;
import com.cinevault.backend.exception.ApiException;
import com.cinevault.backend.repository.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogService {

    private final CityRepository cityRepository;
    private final TheaterRepository theaterRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;
    private final ShowSeatRepository showSeatRepository;

    public CatalogService(
        CityRepository cityRepository,
        TheaterRepository theaterRepository,
        ScreenRepository screenRepository,
        SeatRepository seatRepository,
        MovieRepository movieRepository,
        ShowRepository showRepository,
        ShowSeatRepository showSeatRepository
    ) {
        this.cityRepository = cityRepository;
        this.theaterRepository = theaterRepository;
        this.screenRepository = screenRepository;
        this.seatRepository = seatRepository;
        this.movieRepository = movieRepository;
        this.showRepository = showRepository;
        this.showSeatRepository = showSeatRepository;
    }

    @Transactional(readOnly = true)
    public List<CityDto> getCities() {
        return cityRepository.findAll().stream()
            .map(c -> new CityDto(c.getId(), c.getName(), c.getState()))
            .toList();
    }

    @Transactional
    public CityDto createCity(CreateCityRequest req) {
        if (cityRepository.findByNameIgnoreCase(req.name().trim()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "City already exists");
        }
        City city = new City();
        city.setName(req.name().trim());
        city.setState(req.state());
        city = cityRepository.save(city);
        return new CityDto(city.getId(), city.getName(), city.getState());
    }

    @Transactional(readOnly = true)
    public List<TheaterDto> getTheaters() {
        return theaterRepository.findAll().stream().map(this::toTheaterDto).toList();
    }

    @Transactional
    public TheaterDto createTheater(CreateTheaterRequest req) {
        City city = cityRepository.findById(req.cityId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "City not found"));
        Theater theater = new Theater();
        theater.setCity(city);
        theater.setName(req.name().trim());
        theater.setAddress(req.address());
        theater = theaterRepository.save(theater);
        return toTheaterDto(theater);
    }

    @Transactional
    public void deleteTheater(Long theaterId) {
        if (!theaterRepository.existsById(theaterId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Theater not found");
        }
        theaterRepository.deleteById(theaterId);
    }

    @Transactional
    public ScreenDto createScreen(Long theaterId, CreateScreenRequest req) {
        Theater theater = theaterRepository.findById(theaterId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Theater not found"));
        Screen screen = new Screen();
        screen.setTheater(theater);
        screen.setName(req.name().trim());
        screen.setTotalRows(req.totalRows());
        screen.setTotalCols(req.totalCols());
        screen = screenRepository.save(screen);

        generateSeatsForScreen(screen);
        return new ScreenDto(
            screen.getId(),
            theater.getId(),
            screen.getName(),
            screen.getTotalRows(),
            screen.getTotalCols()
        );
    }

    public void generateSeatsForScreen(Screen screen) {
        List<Seat> seats = new ArrayList<>();
        int totalRows = screen.getTotalRows();
        int totalCols = screen.getTotalCols();
        for (int r = 0; r < totalRows; r++) {
            String rowLabel = String.valueOf((char) ('A' + r));
            SeatTier tier;
            BigDecimal basePrice;
            if (r >= totalRows - 2) {
                tier = SeatTier.VIP;
                basePrice = new BigDecimal("420.00");
            } else if (r >= 2) {
                tier = SeatTier.PREMIUM;
                basePrice = new BigDecimal("310.00");
            } else {
                tier = SeatTier.REGULAR;
                basePrice = new BigDecimal("220.00");
            }
            for (int c = 1; c <= totalCols; c++) {
                Seat seat = new Seat();
                seat.setScreen(screen);
                seat.setRowLabel(rowLabel);
                seat.setSeatNumber(c);
                seat.setTier(tier);
                seat.setBasePrice(basePrice);
                seats.add(seat);
            }
        }
        seatRepository.saveAll(seats);
    }

    @Transactional(readOnly = true)
    public List<MovieDto> getMovies(Long cityId, String genre, String language, String q) {
        List<Movie> all = movieRepository.findAll();
        List<Long> cityMovieIds = cityId != null
            ? showRepository.findActiveMovieIdsByCityId(cityId, ShowStatus.CANCELLED)
            : null;

        return all.stream()
            .filter(m -> cityMovieIds == null || cityMovieIds.isEmpty() || cityMovieIds.contains(m.getId()))
            .filter(m -> genre == null || genre.isBlank() || m.getGenre().equalsIgnoreCase(genre))
            .filter(m -> language == null || language.isBlank() || m.getLanguage().equalsIgnoreCase(language))
            .filter(m -> {
                if (q == null || q.isBlank()) return true;
                String needle = q.trim().toLowerCase();
                return m.getTitle().toLowerCase().contains(needle)
                    || m.getGenre().toLowerCase().contains(needle)
                    || m.getLanguage().toLowerCase().contains(needle);
            })
            .map(this::toMovieDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public MovieDto getMovie(Long movieId) {
        Movie movie = movieRepository.findById(movieId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Movie not found"));
        return toMovieDto(movie);
    }

    @Transactional
    public MovieDto createMovie(MovieRequest req) {
        Movie movie = new Movie();
        applyMovieRequest(movie, req);
        return toMovieDto(movieRepository.save(movie));
    }

    @Transactional
    public MovieDto updateMovie(Long movieId, MovieRequest req) {
        Movie movie = movieRepository.findById(movieId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Movie not found"));
        applyMovieRequest(movie, req);
        return toMovieDto(movieRepository.save(movie));
    }

    @Transactional
    public void deleteMovie(Long movieId) {
        if (!movieRepository.existsById(movieId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Movie not found");
        }
        movieRepository.deleteById(movieId);
    }

    @Transactional(readOnly = true)
    public List<ShowDto> getMovieShows(Long movieId, Long cityId, LocalDate date) {
        LocalDateTime start = date != null ? date.atStartOfDay() : null;
        LocalDateTime end = date != null ? date.plusDays(1).atStartOfDay() : null;
        return showRepository.findMovieShows(movieId, cityId, start, end, ShowStatus.CANCELLED)
            .stream()
            .map(this::toShowDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ShowDto> getAllShowsForAdmin() {
        return showRepository.findAllEnrichedOrderByStartTimeDesc().stream()
            .limit(80)
            .map(this::toShowDto)
            .toList();
    }

    @Transactional
    public ShowDto createShow(CreateShowRequest req) {
        Movie movie = movieRepository.findById(req.movieId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Movie not found"));
        Screen screen = screenRepository.findById(req.screenId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Screen not found"));

        Show show = new Show();
        show.setMovie(movie);
        show.setScreen(screen);
        show.setStartTime(req.startTime());
        show.setEndTime(req.startTime().plusMinutes(movie.getDurationMins()));
        show.setStatus(ShowStatus.SCHEDULED);
        show = showRepository.save(show);

        initializeShowSeats(show);
        return toShowDto(show);
    }

    public void initializeShowSeats(Show show) {
        List<Seat> seats = seatRepository.findByScreenIdOrderByRowLabelAscSeatNumberAsc(
            show.getScreen().getId()
        );
        List<ShowSeat> showSeats = new ArrayList<>(seats.size());
        for (Seat seat : seats) {
            ShowSeat ss = new ShowSeat();
            ss.setShow(show);
            ss.setSeat(seat);
            ss.setPrice(seat.getBasePrice());
            ss.setStatus(SeatStatus.AVAILABLE);
            showSeats.add(ss);
        }
        showSeatRepository.saveAll(showSeats);
    }

    @Transactional
    public void deleteShow(Long showId) {
        if (!showRepository.existsById(showId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Show not found");
        }
        showRepository.deleteById(showId);
    }

    public ShowDto toShowDto(Show show) {
        Movie m = show.getMovie();
        Screen sc = show.getScreen();
        Theater t = sc.getTheater();
        City c = t.getCity();
        long available = showSeatRepository.countByShowIdAndStatus(show.getId(), SeatStatus.AVAILABLE);
        long total = showSeatRepository.countByShowId(show.getId());
        return new ShowDto(
            show.getId(),
            m.getId(),
            m.getTitle(),
            m.getLanguage(),
            m.getRating(),
            m.getDurationMins(),
            sc.getId(),
            sc.getName(),
            t.getId(),
            t.getName(),
            t.getAddress(),
            c.getId(),
            c.getName(),
            show.getStartTime(),
            show.getEndTime(),
            show.getStatus().name(),
            available,
            total
        );
    }

    private TheaterDto toTheaterDto(Theater theater) {
        List<ScreenDto> screens = screenRepository.findByTheaterId(theater.getId()).stream()
            .map(s -> new ScreenDto(
                s.getId(),
                theater.getId(),
                s.getName(),
                s.getTotalRows(),
                s.getTotalCols()
            ))
            .toList();
        return new TheaterDto(
            theater.getId(),
            theater.getCity().getId(),
            theater.getCity().getName(),
            theater.getName(),
            theater.getAddress(),
            screens
        );
    }

    private MovieDto toMovieDto(Movie m) {
        return new MovieDto(
            m.getId(),
            m.getTitle(),
            m.getDescription(),
            m.getLanguage(),
            m.getGenre(),
            m.getDurationMins(),
            m.getReleaseDate(),
            m.getPosterUrl(),
            m.getRating()
        );
    }

    private void applyMovieRequest(Movie m, MovieRequest req) {
        m.setTitle(req.title().trim());
        m.setDescription(req.description());
        m.setLanguage(req.language().trim());
        m.setGenre(req.genre().trim());
        m.setDurationMins(req.durationMins());
        m.setReleaseDate(req.releaseDate() != null ? req.releaseDate() : LocalDate.now());
        m.setPosterUrl(req.posterUrl());
        m.setRating(req.rating() != null && !req.rating().isBlank() ? req.rating() : "UA 13+");
    }
}
