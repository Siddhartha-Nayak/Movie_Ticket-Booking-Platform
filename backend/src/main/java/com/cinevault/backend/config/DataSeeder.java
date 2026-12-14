package com.cinevault.backend.config;

import com.cinevault.backend.entity.*;
import com.cinevault.backend.entity.Enums.Role;
import com.cinevault.backend.entity.Enums.ShowStatus;
import com.cinevault.backend.repository.*;
import com.cinevault.backend.service.CatalogService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final CityRepository cityRepository;
    private final TheaterRepository theaterRepository;
    private final ScreenRepository screenRepository;
    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;
    private final CatalogService catalogService;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
        UserRepository userRepository,
        CityRepository cityRepository,
        TheaterRepository theaterRepository,
        ScreenRepository screenRepository,
        MovieRepository movieRepository,
        ShowRepository showRepository,
        CatalogService catalogService,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.cityRepository = cityRepository;
        this.theaterRepository = theaterRepository;
        this.screenRepository = screenRepository;
        this.movieRepository = movieRepository;
        this.showRepository = showRepository;
        this.catalogService = catalogService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUsers();
        if (cityRepository.count() > 0) return;

        City hyd = saveCity("Hyderabad", "Telangana");
        City blr = saveCity("Bengaluru", "Karnataka");
        City mum = saveCity("Mumbai", "Maharashtra");

        Theater amb = saveTheater(hyd, "AMB Cinemas — Gachibowli", "Sarath City Capital Mall, Kondapur, Hyderabad");
        Theater prasads = saveTheater(hyd, "Prasads Multiplex IMAX", "Necklace Road, Khairatabad, Hyderabad");
        Theater pvr = saveTheater(blr, "PVR Director's Cut — Orion", "Brigade Gateway, Rajajinagar, Bengaluru");
        Theater inox = saveTheater(mum, "Maison INOX — Jio World Plaza", "Bandra Kurla Complex, Mumbai");

        List<Screen> screens = List.of(
            saveScreen(amb, "Audi 1 • Laser Dolby", 7, 10),
            saveScreen(amb, "Audi 2 • Atmos", 6, 10),
            saveScreen(prasads, "PCX Giant Screen", 8, 12),
            saveScreen(pvr, "Luxe Screen 1", 6, 10),
            saveScreen(inox, "Maison IMAX", 7, 10)
        );

        List<Movie> movies = List.of(
            saveMovie(
                "Interstellar: Beyond the Horizon",
                "A team of deep-space navigators crosses a newly discovered wormhole in search of a habitable world while racing against relativistic time.",
                "English", "Sci-Fi", 169, LocalDate.of(2026, 11, 12), "UA 13+"
            ),
            saveMovie(
                "Kalki: The Obsidian Dawn",
                "In a fractured megacity built atop ancient ruins, a bounty hunter and a rebel archivist uncover a relic that rewrites the fate of the last sanctuary.",
                "Telugu", "Action", 158, LocalDate.of(2026, 12, 1), "UA 16+"
            ),
            saveMovie(
                "The Midnight Projectionist",
                "An aging cinema operator in old Bombay discovers hidden reels that link three unsolved mysteries from the golden era of celluloid.",
                "Hindi", "Thriller", 134, LocalDate.of(2026, 11, 28), "UA 13+"
            ),
            saveMovie(
                "Monsoon in Kyoto",
                "Two architects from different continents spend seven rainy days restoring a forgotten wooden theater, confronting ambition, memory, and timing.",
                "English", "Drama", 122, LocalDate.of(2026, 12, 5), "U"
            ),
            saveMovie(
                "Velocity Protocol",
                "A retired motorsport strategist returns for one final nocturnal street championship where every pit-wall decision is a high-stakes gamble.",
                "Tamil", "Action", 146, LocalDate.of(2026, 12, 10), "UA 16+"
            ),
            saveMovie(
                "The Grand Automaton",
                "An eccentric watchmaker and his granddaughter travel across alpine rail lines to perform with a clockwork orchestra before the winter solstice.",
                "English", "Animation", 112, LocalDate.of(2026, 12, 8), "U"
            )
        );

        LocalTime[] slots = {
            LocalTime.of(10, 30),
            LocalTime.of(14, 15),
            LocalTime.of(18, 0),
            LocalTime.of(21, 30)
        };

        LocalDate today = LocalDate.now();
        for (int day = 0; day < 3; day++) {
            LocalDate date = today.plusDays(day);
            for (int mIdx = 0; mIdx < movies.size(); mIdx++) {
                Movie movie = movies.get(mIdx);
                for (int sIdx = 0; sIdx < screens.size(); sIdx++) {
                    if ((mIdx + sIdx + day) % 2 != 0) continue;
                    Screen screen = screens.get(sIdx);
                    LocalTime slot = slots[(mIdx + sIdx) % slots.length];
                    Show show = new Show();
                    show.setMovie(movie);
                    show.setScreen(screen);
                    show.setStartTime(LocalDateTime.of(date, slot));
                    show.setEndTime(show.getStartTime().plusMinutes(movie.getDurationMins()));
                    show.setStatus(ShowStatus.SCHEDULED);
                    show = showRepository.save(show);
                    catalogService.initializeShowSeats(show);
                }
            }
        }
    }

    private void seedUsers() {
        if (!userRepository.existsByEmailIgnoreCase("customer@cinevault.com")) {
            User customer = new User();
            customer.setName("Aarav Sharma");
            customer.setEmail("customer@cinevault.com");
            customer.setPasswordHash(passwordEncoder.encode("customer123"));
            customer.setRole(Role.CUSTOMER);
            userRepository.save(customer);
        }
        if (!userRepository.existsByEmailIgnoreCase("admin@cinevault.com")) {
            User admin = new User();
            admin.setName("Siddhartha Nayak");
            admin.setEmail("admin@cinevault.com");
            admin.setPasswordHash(passwordEncoder.encode("admin123"));
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);
        }
    }

    private City saveCity(String name, String state) {
        City c = new City();
        c.setName(name);
        c.setState(state);
        return cityRepository.save(c);
    }

    private Theater saveTheater(City city, String name, String address) {
        Theater t = new Theater();
        t.setCity(city);
        t.setName(name);
        t.setAddress(address);
        return theaterRepository.save(t);
    }

    private Screen saveScreen(Theater theater, String name, int rows, int cols) {
        Screen s = new Screen();
        s.setTheater(theater);
        s.setName(name);
        s.setTotalRows(rows);
        s.setTotalCols(cols);
        s = screenRepository.save(s);
        catalogService.generateSeatsForScreen(s);
        return s;
    }

    private Movie saveMovie(
        String title,
        String description,
        String language,
        String genre,
        int durationMins,
        LocalDate releaseDate,
        String rating
    ) {
        Movie m = new Movie();
        m.setTitle(title);
        m.setDescription(description);
        m.setLanguage(language);
        m.setGenre(genre);
        m.setDurationMins(durationMins);
        m.setReleaseDate(releaseDate);
        m.setRating(rating);
        return movieRepository.save(m);
    }
}
