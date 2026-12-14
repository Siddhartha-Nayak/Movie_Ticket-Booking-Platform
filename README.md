# Movie Ticket Booking Platform

A full-stack **Movie Ticket Booking Platform** built with **React**, **Java Spring Boot**, **Swagger UI**, and **PostgreSQL**, designed for a team of 2 with concurrency-safe seat booking, role-based access, and an admin management dashboard.

---

## 1. Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React (Vite), HTML5, CSS3, JavaScript (ES6+) |
| **Backend** | Java 21, Spring Boot 3, Spring Web, Spring Data JPA, Spring Security |
| **API Docs** | `springdoc-openapi` (Swagger UI at `/swagger-ui.html`) |
| **Database** | PostgreSQL + Flyway (versioned SQL migrations) |
| **Auth** | Stateless JWT (short-lived access token + refresh token) |
| **Local Infra** | Docker Compose (PostgreSQL) |

---

## 2. Core Design Decisions

- **Two User Roles (`CUSTOMER`, `ADMIN`)**
  - **Public (unauthenticated):** Browse movies, cities, theaters, showtimes, and live seat availability.
  - **`CUSTOMER`:** Lock seats, complete booking/checkout, view booking history & e-ticket, cancel bookings.
  - **`ADMIN`:** Manage movies, cities, theaters, screens/seat layouts, showtimes, and view bookings/revenue.
- **Concurrency-Safe Seat Locking (PostgreSQL-Native)**
  - Seat state machine per show: `AVAILABLE` -> `LOCKED` -> `BOOKED`.
  - When a user selects seats, the backend acquires row-level pessimistic locks (`SELECT ... FOR UPDATE` on `show_seats` ordered by `seat_id` to prevent deadlocks), validates availability, and holds seats for **7 minutes** (`lock_expires_at`).
  - Expired locks are released automatically via both **lazy expiry checks** on read/lock and a **Spring `@Scheduled` cleanup job**.
- **Payments (Default for MVP)**
  - Simulated checkout endpoint with an `Idempotency-Key` header (supports `SUCCESS` / `FAILURE` test flows) so booking confirmation and lock release work end-to-end without blocking on external payment gateway credentials. Easily swappable with Stripe/Razorpay later.

---

## 3. Domain Model (PostgreSQL Tables)

- `users` (`id`, `name`, `email`, `password_hash`, `role`, `created_at`)
- `refresh_tokens` (`id`, `user_id`, `token`, `expires_at`, `revoked`)
- `cities` (`id`, `name`, `state`)
- `theaters` (`id`, `city_id`, `name`, `address`)
- `screens` (`id`, `theater_id`, `name`, `total_rows`, `total_cols`)
- `seats` (`id`, `screen_id`, `row_label`, `seat_number`, `tier`, `base_price`)
- `movies` (`id`, `title`, `description`, `language`, `genre`, `duration_mins`, `release_date`, `poster_url`, `rating`)
- `shows` (`id`, `movie_id`, `screen_id`, `start_time`, `end_time`, `status`)
- `show_seats` (`id`, `show_id`, `seat_id`, `price`, `status`, `locked_by_user_id`, `lock_expires_at`, `booking_id`)
- `bookings` (`id`, `user_id`, `show_id`, `total_amount`, `status`, `booking_code`, `created_at`)
- `payments` (`id`, `booking_id`, `idempotency_key`, `amount`, `status`, `provider_ref`, `created_at`)

---

## 4. REST API Overview (`/api/v1`)

All endpoints are documented and testable in **Swagger UI** (`/swagger-ui.html`) with Bearer JWT auth.

### Auth (`/api/v1/auth`)
- `POST /register` — Register a customer account
- `POST /login` — Authenticate and receive access + refresh tokens
- `POST /refresh` — Issue a new access token
- `GET /me` — Get current authenticated user profile

### Public Catalog
- `GET /api/v1/cities` — List supported cities
- `GET /api/v1/movies` — List/search movies (filter by `cityId`, `genre`, `language`, `q`)
- `GET /api/v1/movies/{movieId}` — Movie details
- `GET /api/v1/movies/{movieId}/shows` — Showtimes grouped by theater (filter by `cityId`, `date`)
- `GET /api/v1/shows/{showId}/seats` — Live seat map with status (`AVAILABLE`, `LOCKED`, `BOOKED`) and pricing

### Customer Bookings & Payments (Requires `CUSTOMER` or `ADMIN` JWT)
- `POST /api/v1/bookings/lock` — Lock selected seats for 7 minutes and create a `PENDING` booking
- `POST /api/v1/bookings/{bookingId}/confirm` — Confirm payment (with `Idempotency-Key`) and mark seats `BOOKED`
- `POST /api/v1/bookings/{bookingId}/cancel` — Cancel booking and release seats
- `GET /api/v1/bookings/my` — List current user's bookings
- `GET /api/v1/bookings/{bookingId}/ticket` — E-ticket details & booking code

### Admin Management (Requires `ADMIN` JWT)
- `POST/PUT/DELETE /api/v1/admin/movies` — Manage movies
- `POST/PUT/DELETE /api/v1/admin/cities` — Manage cities
- `POST/PUT/DELETE /api/v1/admin/theaters` — Manage theaters
- `POST/PUT /api/v1/admin/theaters/{theaterId}/screens` — Create screens & generate seat grids
- `POST/PUT/DELETE /api/v1/admin/shows` — Schedule shows (auto-generates `show_seats`)
- `GET /api/v1/admin/bookings` — View bookings & basic revenue summary

---

## 5. Team of 2 — Roles & Responsibilities

To let both teammates work in parallel without blocking each other, split ownership cleanly between **Backend + DB** and **Frontend + UX**, synced around the Swagger/OpenAPI contract.

### Developer 1 — Backend, Database & Concurrency (Spring Boot + PostgreSQL)
- **Setup & Infra:** Initialize Spring Boot 3 project (Maven/Gradle), `docker-compose.yml` for PostgreSQL, Flyway migrations, and seed data (sample cities, theaters, screens, movies, shows, admin user).
- **Auth & Security:** Configure Spring Security, password hashing (BCrypt), JWT access/refresh tokens, CORS for React dev server, and role-based route protection.
- **Catalog & Admin APIs:** Implement CRUD + search/filter endpoints for cities, movies, theaters, screens/seats, and shows.
- **Booking Engine:** Implement `SELECT ... FOR UPDATE` seat locking, 7-minute hold expiry (`@Scheduled` + lazy check), idempotent payment confirmation, booking cancellation, and ticket retrieval.
- **Docs & Testing:** Configure Swagger UI (`springdoc-openapi` with JWT Authorize support), global exception handling (`400`/`401`/`403`/`404`/`409`), and unit + concurrent integration tests proving two users cannot double-book the same seat.

### Developer 2 — Frontend & UX (React + HTML/CSS/JS)
- **Setup & Core Architecture:** Initialize React (Vite) app, folder structure, React Router, central API client (Axios/Fetch with automatic JWT attach + token refresh on `401`), and auth context/protected routes.
- **Public Discovery Flows:** Home / Now Showing page, city selector, movie search & filters, Movie Details page, and Showtime selector grouped by theater and date.
- **Interactive Seat Map:** Visual screen layout grouped by rows & seat tiers (`REGULAR`, `PREMIUM`, `VIP`), live status styling (`Available`, `Selected`, `Locked`, `Booked`), price summary, and seat-hold countdown timer.
- **Checkout & Tickets:** Login/Register modal or pages, mock checkout screen (with idempotency key & failure/retry handling), Booking Confirmation & E-Ticket view, and "My Bookings" page with cancel action.
- **Admin Dashboard:** Protected `/admin` portal with forms/tables to manage Movies, Theaters, Screens, Shows, and view Bookings/Revenue.

---

## 6. Execution Roadmap (4 Milestones)

| Phase | Developer 1 (Backend) | Developer 2 (Frontend) | Sync Checkpoint |
| --- | --- | --- | --- |
| **Phase 1: Foundation** | Spring Boot skeleton, Docker Postgres, Flyway schema, seed data, Swagger UI | React + Vite setup, layout shell, routing, mock JSON data matching API contract | Agree on exact API request/response JSON shapes |
| **Phase 2: Auth & Catalog** | Auth endpoints (JWT + refresh) + Public Catalog endpoints | Login/Register UI + Home, Movie Details, Showtimes wired to live API | End-to-end browse + login works locally |
| **Phase 3: Seat Booking** | Pessimistic seat locking, hold expiry job, confirm/cancel booking, concurrency tests | Interactive seat map, countdown timer, checkout, e-ticket, My Bookings | Two browser sessions race for the same seat — only one succeeds |
| **Phase 4: Admin & Polish** | Admin CRUD + bookings/revenue endpoints, error handling, final test pass | Admin dashboard UI, loading/error states, responsive CSS polish | Full demo walkthrough & README setup verification |

---

## 7. Planned Repository Structure

```text
Movie-Ticket-Booking-Platform/
├── backend/                  # Java Spring Boot 3 REST API
│   ├── src/main/java/...
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/     # Flyway SQL migrations
├── frontend/                 # React (Vite) web app
│   ├── src/
│   │   ├── api/              # HTTP client & endpoint wrappers
│   │   ├── components/       # Reusable UI & SeatMap components
│   │   ├── context/          # Auth & City context
│   │   └── pages/            # Customer & Admin pages
│   └── package.json
├── docker-compose.yml        # PostgreSQL container for local dev
└── README.md
```

---

## 8. Team Git Workflow

1. Keep `main` always buildable — never push directly to `main`.
2. Create feature branches: `feat/backend-auth`, `feat/frontend-seat-map`, etc.
3. Backend changes that modify request/response DTOs must update Swagger docs and ping the frontend teammate before merging.
4. Open a PR for each milestone/feature and have the other teammate review before merging.
