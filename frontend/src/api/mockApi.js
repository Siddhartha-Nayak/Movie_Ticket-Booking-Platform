import { ApiError, tokenStorage } from './httpClient';

const STORAGE_KEY = 'cinevault_mock_db_v1';
const HOLD_DURATION_MS = 7 * 60 * 1000;

function formatDateOffset(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSeatLayout(screenId, totalRows = 7, totalCols = 10) {
  const rows = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0, totalRows).split('');
  const seats = [];
  let seq = 1;
  rows.forEach((rowLabel, rowIdx) => {
    let tier = 'REGULAR';
    let basePrice = 220;
    if (rowIdx >= totalRows - 2) {
      tier = 'VIP';
      basePrice = 420;
    } else if (rowIdx >= 2) {
      tier = 'PREMIUM';
      basePrice = 310;
    }
    for (let seatNumber = 1; seatNumber <= totalCols; seatNumber += 1) {
      seats.push({
        id: Number(`${screenId}${String(seq).padStart(3, '0')}`),
        screenId,
        rowLabel,
        seatNumber,
        label: `${rowLabel}${seatNumber}`,
        tier,
        basePrice,
      });
      seq += 1;
    }
  });
  return seats;
}

function buildShowSeats(showId, seats, seedOffset = 0) {
  return seats.map((seat, idx) => {
    let status = 'AVAILABLE';
    let lockedByUserId = null;
    let lockExpiresAt = null;
    const hash = (idx * 7 + showId * 13 + seedOffset) % 29;
    if (hash === 2 || hash === 9 || hash === 17) {
      status = 'BOOKED';
    } else if (hash === 5) {
      status = 'LOCKED';
      lockedByUserId = 999;
      lockExpiresAt = new Date(Date.now() + 4 * 60 * 1000).toISOString();
    }
    return {
      id: Number(`${showId}${String(idx + 1).padStart(3, '0')}`),
      showId,
      seatId: seat.id,
      rowLabel: seat.rowLabel,
      seatNumber: seat.seatNumber,
      label: seat.label,
      tier: seat.tier,
      price: seat.basePrice,
      status,
      lockedByUserId,
      lockExpiresAt,
      bookingId: status === 'BOOKED' ? 9000 + showId : null,
    };
  });
}

function createSeedDb() {
  const cities = [
    { id: 1, name: 'Hyderabad', state: 'Telangana' },
    { id: 2, name: 'Bengaluru', state: 'Karnataka' },
    { id: 3, name: 'Mumbai', state: 'Maharashtra' },
  ];

  const theaters = [
    {
      id: 1,
      cityId: 1,
      name: 'AMB Cinemas — Gachibowli',
      address: 'Sarath City Capital Mall, Kondapur, Hyderabad',
    },
    {
      id: 2,
      cityId: 1,
      name: 'Prasads Multiplex IMAX',
      address: 'Necklace Road, Khairatabad, Hyderabad',
    },
    {
      id: 3,
      cityId: 2,
      name: 'PVR Director’s Cut — Orion',
      address: 'Brigade Gateway, Rajajinagar, Bengaluru',
    },
    {
      id: 4,
      cityId: 3,
      name: 'Maison INOX — Jio World Plaza',
      address: 'Bandra Kurla Complex, Mumbai',
    },
  ];

  const screens = [
    { id: 1, theaterId: 1, name: 'Audi 1 • Laser Dolby', totalRows: 7, totalCols: 10 },
    { id: 2, theaterId: 1, name: 'Audi 2 • Atmos', totalRows: 6, totalCols: 10 },
    { id: 3, theaterId: 2, name: 'PCX Giant Screen', totalRows: 8, totalCols: 12 },
    { id: 4, theaterId: 3, name: 'Luxe Screen 1', totalRows: 6, totalCols: 10 },
    { id: 5, theaterId: 4, name: 'Maison IMAX', totalRows: 7, totalCols: 10 },
  ];

  const seatsByScreen = {};
  screens.forEach((screen) => {
    seatsByScreen[screen.id] = buildSeatLayout(
      screen.id,
      screen.totalRows,
      screen.totalCols
    );
  });

  const movies = [
    {
      id: 1,
      title: 'Interstellar: Beyond the Horizon',
      description:
        'A team of deep-space navigators crosses a newly discovered wormhole in search of a habitable world while racing against relativistic time.',
      language: 'English',
      genre: 'Sci-Fi',
      durationMins: 169,
      releaseDate: '2026-11-12',
      rating: 'UA 13+',
      imdbScore: '8.7',
      posterAccent: 'linear-gradient(155deg, #1b2845 0%, #274060 45%, #c58940 100%)',
      posterUrl: '',
    },
    {
      id: 2,
      title: 'Kalki: The Obsidian Dawn',
      description:
        'In a fractured megacity built atop ancient ruins, a bounty hunter and a rebel archivist uncover a relic that rewrites the fate of the last sanctuary.',
      language: 'Telugu',
      genre: 'Action',
      durationMins: 158,
      releaseDate: '2026-12-01',
      rating: 'UA 16+',
      imdbScore: '8.4',
      posterAccent: 'linear-gradient(155deg, #3b1c32 0%, #6a1e55 48%, #e2b45a 100%)',
      posterUrl: '',
    },
    {
      id: 3,
      title: 'The Midnight Projectionist',
      description:
        'An aging cinema operator in old Bombay discovers hidden reels that link three unsolved mysteries from the golden era of celluloid.',
      language: 'Hindi',
      genre: 'Thriller',
      durationMins: 134,
      releaseDate: '2026-11-28',
      rating: 'UA 13+',
      imdbScore: '8.2',
      posterAccent: 'linear-gradient(155deg, #2d142c 0%, #801336 52%, #ee4540 100%)',
      posterUrl: '',
    },
    {
      id: 4,
      title: 'Monsoon in Kyoto',
      description:
        'Two architects from different continents spend seven rainy days restoring a forgotten wooden theater, confronting ambition, memory, and timing.',
      language: 'English',
      genre: 'Drama',
      durationMins: 122,
      releaseDate: '2026-12-05',
      rating: 'U',
      imdbScore: '8.1',
      posterAccent: 'linear-gradient(155deg, #132a13 0%, #31572c 50%, #d4a373 100%)',
      posterUrl: '',
    },
    {
      id: 5,
      title: 'Velocity Protocol',
      description:
        'A retired motorsport strategist returns for one final nocturnal street championship where every pit-wall decision is a high-stakes gamble.',
      language: 'Tamil',
      genre: 'Action',
      durationMins: 146,
      releaseDate: '2026-12-10',
      rating: 'UA 16+',
      imdbScore: '7.9',
      posterAccent: 'linear-gradient(155deg, #1f1d2b 0%, #9b2226 52%, #ca6702 100%)',
      posterUrl: '',
    },
    {
      id: 6,
      title: 'The Grand Automaton',
      description:
        'An eccentric watchmaker and his granddaughter travel across alpine rail lines to perform with a clockwork orchestra before the winter solstice.',
      language: 'English',
      genre: 'Animation',
      durationMins: 112,
      releaseDate: '2026-12-08',
      rating: 'U',
      imdbScore: '8.5',
      posterAccent: 'linear-gradient(155deg, #102542 0%, #2a6f97 50%, #e9c46a 100%)',
      posterUrl: '',
    },
  ];

  const shows = [];
  const showSeats = {};
  let nextShowId = 101;

  const times = ['10:30', '14:15', '18:00', '21:30'];
  for (let dayOffset = 0; dayOffset < 4; dayOffset += 1) {
    const dateStr = formatDateOffset(dayOffset);
    movies.forEach((movie, mIdx) => {
      screens.forEach((screen, sIdx) => {
        if ((mIdx + sIdx + dayOffset) % 2 !== 0) return;
        const slotA = times[(mIdx + sIdx) % times.length];
        const slotB = times[(mIdx + sIdx + 2) % times.length];
        [slotA, slotB].forEach((timeStr, tIdx) => {
          const startIso = `${dateStr}T${timeStr}:00`;
          const startDate = new Date(startIso);
          const endDate = new Date(startDate.getTime() + movie.durationMins * 60000);
          const show = {
            id: nextShowId,
            movieId: movie.id,
            screenId: screen.id,
            startTime: startIso,
            endTime: endDate.toISOString(),
            status: 'SCHEDULED',
          };
          shows.push(show);
          showSeats[show.id] = buildShowSeats(
            show.id,
            seatsByScreen[screen.id],
            tIdx + dayOffset
          );
          nextShowId += 1;
        });
      });
    });
  }

  const users = [
    {
      id: 1,
      name: 'Aarav Sharma',
      email: 'customer@cinevault.com',
      password: 'customer123',
      role: 'CUSTOMER',
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      name: 'Siddhartha Nayak',
      email: 'admin@cinevault.com',
      password: 'admin123',
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
    },
  ];

  return {
    users,
    cities,
    theaters,
    screens,
    seatsByScreen,
    movies,
    shows,
    showSeats,
    bookings: [],
    payments: [],
    idempotencyMap: {},
    counters: {
      user: 3,
      city: 4,
      theater: 5,
      screen: 6,
      movie: 7,
      show: nextShowId + 1,
      booking: 5001,
      payment: 8001,
    },
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback to seed
  }
  const seeded = createSeedDb();
  saveDb(seeded);
  return seeded;
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function releaseExpiredLocks(db, showId = null) {
  const now = Date.now();
  const targetShowIds = showId ? [showId] : Object.keys(db.showSeats);
  let changed = false;

  targetShowIds.forEach((id) => {
    const seats = db.showSeats[id];
    if (!seats) return;
    seats.forEach((seat) => {
      if (
        seat.status === 'LOCKED' &&
        seat.lockExpiresAt &&
        new Date(seat.lockExpiresAt).getTime() <= now
      ) {
        seat.status = 'AVAILABLE';
        seat.lockedByUserId = null;
        seat.lockExpiresAt = null;
        if (seat.bookingId) {
          const booking = db.bookings.find((b) => b.id === seat.bookingId);
          if (booking && booking.status === 'PENDING') {
            booking.status = 'EXPIRED';
          }
          seat.bookingId = null;
        }
        changed = true;
      }
    });
  });

  if (changed) saveDb(db);
}

function getAuthUser(db, { required = true, adminOnly = false } = {}) {
  const token = tokenStorage.getAccessToken();
  if (!token) {
    if (required) throw new ApiError('Authentication required. Please sign in.', 401);
    return null;
  }
  const match = token.match(/^mock-access-(\d+)$/);
  if (!match) {
    if (required) throw new ApiError('Invalid or expired session token.', 401);
    return null;
  }
  const userId = Number(match[1]);
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    if (required) throw new ApiError('User session not found.', 401);
    return null;
  }
  if (adminOnly && user.role !== 'ADMIN') {
    throw new ApiError('Admin privileges are required for this action.', 403);
  }
  return user;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function enrichShow(db, show) {
  const movie = db.movies.find((m) => m.id === show.movieId);
  const screen = db.screens.find((s) => s.id === show.screenId);
  const theater = screen
    ? db.theaters.find((t) => t.id === screen.theaterId)
    : null;
  const city = theater ? db.cities.find((c) => c.id === theater.cityId) : null;
  const seats = db.showSeats[show.id] || [];
  const availableCount = seats.filter((s) => s.status === 'AVAILABLE').length;
  return {
    ...show,
    movieTitle: movie?.title || 'Unknown Movie',
    movieLanguage: movie?.language || '',
    movieRating: movie?.rating || '',
    movieDurationMins: movie?.durationMins || 120,
    screenName: screen?.name || 'Screen',
    theaterId: theater?.id,
    theaterName: theater?.name || 'Theater',
    theaterAddress: theater?.address || '',
    cityId: city?.id,
    cityName: city?.name || '',
    availableSeats: availableCount,
    totalSeats: seats.length,
  };
}

function enrichBooking(db, booking) {
  const show = db.shows.find((s) => s.id === booking.showId);
  const enrichedShow = show ? enrichShow(db, show) : null;
  const user = db.users.find((u) => u.id === booking.userId);
  return {
    ...booking,
    userName: user?.name || 'Customer',
    userEmail: user?.email || '',
    show: enrichedShow,
  };
}

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockApi = {
  async register({ name, email, password }) {
    await delay();
    const db = loadDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new ApiError('An account with this email already exists.', 409);
    }
    const newUser = {
      id: db.counters.user++,
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'CUSTOMER',
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);
    return {
      accessToken: `mock-access-${newUser.id}`,
      refreshToken: `mock-refresh-${newUser.id}`,
      user: sanitizeUser(newUser),
    };
  },

  async login({ email, password }) {
    await delay();
    const db = loadDb();
    const normalizedEmail = email.trim().toLowerCase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );
    if (!user) {
      throw new ApiError('Invalid email or password.', 401);
    }
    return {
      accessToken: `mock-access-${user.id}`,
      refreshToken: `mock-refresh-${user.id}`,
      user: sanitizeUser(user),
    };
  },

  async me() {
    await delay(80);
    const db = loadDb();
    const user = getAuthUser(db, { required: true });
    return sanitizeUser(user);
  },

  async getCities() {
    await delay(100);
    const db = loadDb();
    return db.cities;
  },

  async getMovies(filters = {}) {
    await delay(140);
    const db = loadDb();
    let list = [...db.movies];
    if (filters.cityId) {
      const cityId = Number(filters.cityId);
      const theaterIds = db.theaters
        .filter((t) => t.cityId === cityId)
        .map((t) => t.id);
      const screenIds = db.screens
        .filter((s) => theaterIds.includes(s.theaterId))
        .map((s) => s.id);
      const movieIds = new Set(
        db.shows
          .filter((sh) => screenIds.includes(sh.screenId) && sh.status !== 'CANCELLED')
          .map((sh) => sh.movieId)
      );
      if (movieIds.size > 0) {
        list = list.filter((m) => movieIds.has(m.id));
      }
    }
    if (filters.genre && filters.genre !== 'ALL') {
      list = list.filter((m) => m.genre.toLowerCase() === filters.genre.toLowerCase());
    }
    if (filters.language && filters.language !== 'ALL') {
      list = list.filter(
        (m) => m.language.toLowerCase() === filters.language.toLowerCase()
      );
    }
    if (filters.q) {
      const q = filters.q.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.genre.toLowerCase().includes(q) ||
          m.language.toLowerCase().includes(q)
      );
    }
    return list;
  },

  async getMovie(movieId) {
    await delay(100);
    const db = loadDb();
    const movie = db.movies.find((m) => m.id === Number(movieId));
    if (!movie) throw new ApiError('Movie not found.', 404);
    return movie;
  },

  async getMovieShows(movieId, { cityId, date } = {}) {
    await delay(140);
    const db = loadDb();
    releaseExpiredLocks(db);
    let list = db.shows
      .filter((s) => s.movieId === Number(movieId) && s.status !== 'CANCELLED')
      .map((s) => enrichShow(db, s));

    if (cityId) {
      list = list.filter((s) => s.cityId === Number(cityId));
    }
    if (date) {
      list = list.filter((s) => s.startTime.startsWith(date));
    }
    list.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return list;
  },

  async getShowSeats(showId) {
    await delay(140);
    const db = loadDb();
    const numericShowId = Number(showId);
    const show = db.shows.find((s) => s.id === numericShowId);
    if (!show) throw new ApiError('Show not found.', 404);
    releaseExpiredLocks(db, numericShowId);
    return {
      show: enrichShow(db, show),
      seats: db.showSeats[numericShowId] || [],
    };
  },

  async lockSeats({ showId, seatIds }) {
    await delay(220);
    const db = loadDb();
    const user = getAuthUser(db, { required: true });
    const numericShowId = Number(showId);
    releaseExpiredLocks(db, numericShowId);

    const seats = db.showSeats[numericShowId];
    if (!seats) throw new ApiError('Show not found.', 404);
    if (!seatIds || seatIds.length === 0) {
      throw new ApiError('Please select at least one seat.', 400);
    }
    if (seatIds.length > 8) {
      throw new ApiError('You can hold up to 8 seats per booking.', 400);
    }

    const sortedIds = [...seatIds].map(Number).sort((a, b) => a - b);
    const selectedSeats = sortedIds.map((id) => seats.find((s) => s.id === id));

    if (selectedSeats.some((s) => !s)) {
      throw new ApiError('One or more selected seats do not exist.', 404);
    }

    const unavailable = selectedSeats.filter(
      (s) => s.status !== 'AVAILABLE' && !(s.status === 'LOCKED' && s.lockedByUserId === user.id)
    );
    if (unavailable.length > 0) {
      throw new ApiError(
        `Seat(s) ${unavailable.map((s) => s.label).join(', ')} are no longer available.`,
        409
      );
    }

    const lockExpiresAt = new Date(Date.now() + HOLD_DURATION_MS).toISOString();
    const bookingId = db.counters.booking++;
    const bookingCode = `CV-${String(bookingId).slice(-4)}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const totalAmount = selectedSeats.reduce((sum, s) => sum + s.price, 0);

    selectedSeats.forEach((seat) => {
      seat.status = 'LOCKED';
      seat.lockedByUserId = user.id;
      seat.lockExpiresAt = lockExpiresAt;
      seat.bookingId = bookingId;
    });

    const booking = {
      id: bookingId,
      userId: user.id,
      showId: numericShowId,
      seatIds: sortedIds,
      seatLabels: selectedSeats.map((s) => s.label),
      seatDetails: selectedSeats.map((s) => ({
        id: s.id,
        label: s.label,
        tier: s.tier,
        price: s.price,
      })),
      totalAmount,
      status: 'PENDING',
      bookingCode,
      lockExpiresAt,
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(booking);
    saveDb(db);
    return enrichBooking(db, booking);
  },

  async confirmBooking(bookingId, { simulateOutcome = 'SUCCESS', idempotencyKey }) {
    await delay(350);
    const db = loadDb();
    const user = getAuthUser(db, { required: true });

    if (idempotencyKey && db.idempotencyMap[idempotencyKey]) {
      const existingBooking = db.bookings.find(
        (b) => b.id === db.idempotencyMap[idempotencyKey]
      );
      if (existingBooking) return enrichBooking(db, existingBooking);
    }

    const booking = db.bookings.find((b) => b.id === Number(bookingId));
    if (!booking) throw new ApiError('Booking not found.', 404);
    if (booking.userId !== user.id && user.role !== 'ADMIN') {
      throw new ApiError('Forbidden.', 403);
    }

    releaseExpiredLocks(db, booking.showId);

    if (booking.status === 'CONFIRMED') {
      return enrichBooking(db, booking);
    }
    if (booking.status === 'EXPIRED' || booking.status === 'CANCELLED') {
      throw new ApiError('Seat hold expired or booking was cancelled. Please re-select seats.', 409);
    }

    if (simulateOutcome === 'FAILURE') {
      db.payments.push({
        id: db.counters.payment++,
        bookingId: booking.id,
        idempotencyKey: idempotencyKey || `fail-${Date.now()}`,
        amount: booking.totalAmount,
        status: 'FAILED',
        providerRef: `SIM-FAIL-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
      throw new ApiError(
        'Payment authorization declined by bank. Your seats are still held — please retry.',
        402
      );
    }

    const seats = db.showSeats[booking.showId] || [];
    seats.forEach((seat) => {
      if (booking.seatIds.includes(seat.id)) {
        seat.status = 'BOOKED';
        seat.lockExpiresAt = null;
        seat.bookingId = booking.id;
      }
    });

    booking.status = 'CONFIRMED';
    booking.confirmedAt = new Date().toISOString();
    booking.paymentRef = `PAY-${Date.now().toString().slice(-7)}`;

    db.payments.push({
      id: db.counters.payment++,
      bookingId: booking.id,
      idempotencyKey: idempotencyKey || `ok-${Date.now()}`,
      amount: booking.totalAmount,
      status: 'SUCCESS',
      providerRef: booking.paymentRef,
      createdAt: new Date().toISOString(),
    });

    if (idempotencyKey) {
      db.idempotencyMap[idempotencyKey] = booking.id;
    }

    saveDb(db);
    return enrichBooking(db, booking);
  },

  async cancelBooking(bookingId) {
    await delay(200);
    const db = loadDb();
    const user = getAuthUser(db, { required: true });
    const booking = db.bookings.find((b) => b.id === Number(bookingId));
    if (!booking) throw new ApiError('Booking not found.', 404);
    if (booking.userId !== user.id && user.role !== 'ADMIN') {
      throw new ApiError('Forbidden.', 403);
    }
    if (booking.status === 'CANCELLED') {
      return enrichBooking(db, booking);
    }

    const seats = db.showSeats[booking.showId] || [];
    seats.forEach((seat) => {
      if (booking.seatIds.includes(seat.id)) {
        seat.status = 'AVAILABLE';
        seat.lockedByUserId = null;
        seat.lockExpiresAt = null;
        seat.bookingId = null;
      }
    });

    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date().toISOString();
    saveDb(db);
    return enrichBooking(db, booking);
  },

  async getMyBookings() {
    await delay(140);
    const db = loadDb();
    const user = getAuthUser(db, { required: true });
    releaseExpiredLocks(db);
    return db.bookings
      .filter((b) => b.userId === user.id)
      .map((b) => enrichBooking(db, b));
  },

  async getTicket(bookingId) {
    await delay(120);
    const db = loadDb();
    const user = getAuthUser(db, { required: true });
    releaseExpiredLocks(db);
    const booking = db.bookings.find((b) => b.id === Number(bookingId));
    if (!booking) throw new ApiError('Booking not found.', 404);
    if (booking.userId !== user.id && user.role !== 'ADMIN') {
      throw new ApiError('Forbidden.', 403);
    }
    return enrichBooking(db, booking);
  },

  // --- Admin Endpoints ---
  async createMovie(payload) {
    await delay(160);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    const palettes = [
      'linear-gradient(155deg, #1b2845 0%, #274060 45%, #c58940 100%)',
      'linear-gradient(155deg, #2d142c 0%, #801336 52%, #e2b45a 100%)',
      'linear-gradient(155deg, #132a13 0%, #31572c 50%, #d4a373 100%)',
    ];
    const movie = {
      id: db.counters.movie++,
      title: payload.title,
      description: payload.description || '',
      language: payload.language || 'English',
      genre: payload.genre || 'Drama',
      durationMins: Number(payload.durationMins) || 130,
      releaseDate: payload.releaseDate || formatDateOffset(0),
      rating: payload.rating || 'UA 13+',
      imdbScore: payload.imdbScore || '8.0',
      posterUrl: payload.posterUrl || '',
      posterAccent: palettes[db.movies.length % palettes.length],
    };
    db.movies.unshift(movie);
    saveDb(db);
    return movie;
  },

  async updateMovie(movieId, payload) {
    await delay(150);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    const movie = db.movies.find((m) => m.id === Number(movieId));
    if (!movie) throw new ApiError('Movie not found.', 404);
    Object.assign(movie, {
      ...payload,
      durationMins: Number(payload.durationMins) || movie.durationMins,
    });
    saveDb(db);
    return movie;
  },

  async deleteMovie(movieId) {
    await delay(140);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    db.movies = db.movies.filter((m) => m.id !== Number(movieId));
    saveDb(db);
    return null;
  },

  async createCity(payload) {
    await delay(120);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    const city = {
      id: db.counters.city++,
      name: payload.name,
      state: payload.state || '',
    };
    db.cities.push(city);
    saveDb(db);
    return city;
  },

  async getTheaters() {
    await delay(100);
    const db = loadDb();
    return db.theaters.map((t) => ({
      ...t,
      cityName: db.cities.find((c) => c.id === t.cityId)?.name || '',
      screens: db.screens.filter((s) => s.theaterId === t.id),
    }));
  },

  async createTheater(payload) {
    await delay(140);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    const theater = {
      id: db.counters.theater++,
      cityId: Number(payload.cityId),
      name: payload.name,
      address: payload.address || '',
    };
    db.theaters.push(theater);
    saveDb(db);
    return theater;
  },

  async deleteTheater(theaterId) {
    await delay(120);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    db.theaters = db.theaters.filter((t) => t.id !== Number(theaterId));
    db.screens = db.screens.filter((s) => s.theaterId !== Number(theaterId));
    saveDb(db);
    return null;
  },

  async createScreen(theaterId, payload) {
    await delay(140);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    const screen = {
      id: db.counters.screen++,
      theaterId: Number(theaterId),
      name: payload.name,
      totalRows: Number(payload.totalRows) || 6,
      totalCols: Number(payload.totalCols) || 10,
    };
    db.screens.push(screen);
    db.seatsByScreen[screen.id] = buildSeatLayout(
      screen.id,
      screen.totalRows,
      screen.totalCols
    );
    saveDb(db);
    return screen;
  },

  async getAdminShows() {
    await delay(120);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    return db.shows
      .slice()
      .sort((a, b) => b.startTime.localeCompare(a.startTime))
      .slice(0, 60)
      .map((s) => enrichShow(db, s));
  },

  async createShow(payload) {
    await delay(150);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    const movie = db.movies.find((m) => m.id === Number(payload.movieId));
    const screen = db.screens.find((s) => s.id === Number(payload.screenId));
    if (!movie || !screen) {
      throw new ApiError('Valid movie and screen are required.', 400);
    }
    const startDate = new Date(payload.startTime);
    const endDate = new Date(startDate.getTime() + movie.durationMins * 60000);
    const show = {
      id: db.counters.show++,
      movieId: movie.id,
      screenId: screen.id,
      startTime: payload.startTime,
      endTime: endDate.toISOString(),
      status: 'SCHEDULED',
    };
    db.shows.unshift(show);
    const screenSeats =
      db.seatsByScreen[screen.id] ||
      buildSeatLayout(screen.id, screen.totalRows, screen.totalCols);
    db.showSeats[show.id] = screenSeats.map((seat, idx) => ({
      id: Number(`${show.id}${String(idx + 1).padStart(3, '0')}`),
      showId: show.id,
      seatId: seat.id,
      rowLabel: seat.rowLabel,
      seatNumber: seat.seatNumber,
      label: seat.label,
      tier: seat.tier,
      price: seat.basePrice,
      status: 'AVAILABLE',
      lockedByUserId: null,
      lockExpiresAt: null,
      bookingId: null,
    }));
    saveDb(db);
    return enrichShow(db, show);
  },

  async deleteShow(showId) {
    await delay(120);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    db.shows = db.shows.filter((s) => s.id !== Number(showId));
    delete db.showSeats[Number(showId)];
    saveDb(db);
    return null;
  },

  async getAdminBookings() {
    await delay(140);
    const db = loadDb();
    getAuthUser(db, { required: true, adminOnly: true });
    releaseExpiredLocks(db);
    const bookings = db.bookings.map((b) => enrichBooking(db, b));
    const confirmedRevenue = bookings
      .filter((b) => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + b.totalAmount, 0);
    return {
      summary: {
        totalBookings: bookings.length,
        confirmedBookings: bookings.filter((b) => b.status === 'CONFIRMED').length,
        cancelledBookings: bookings.filter((b) => b.status === 'CANCELLED').length,
        totalRevenue: confirmedRevenue,
        activeMovies: db.movies.length,
        activeShows: db.shows.length,
      },
      bookings,
    };
  },
};
