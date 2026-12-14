import { httpRequest } from './httpClient';
import { mockApi } from './mockApi';

export const IS_MOCK_API =
  (import.meta.env.VITE_USE_MOCK_API ?? 'true').toLowerCase() !== 'false';

export const api = {
  // Auth
  register: (payload) =>
    IS_MOCK_API
      ? mockApi.register(payload)
      : httpRequest('/auth/register', { method: 'POST', body: payload }, false),

  login: (payload) =>
    IS_MOCK_API
      ? mockApi.login(payload)
      : httpRequest('/auth/login', { method: 'POST', body: payload }, false),

  me: () => (IS_MOCK_API ? mockApi.me() : httpRequest('/auth/me')),

  // Public Catalog
  getCities: () => (IS_MOCK_API ? mockApi.getCities() : httpRequest('/cities')),

  getMovies: (filters) =>
    IS_MOCK_API
      ? mockApi.getMovies(filters)
      : httpRequest('/movies', { params: filters }),

  getMovie: (movieId) =>
    IS_MOCK_API ? mockApi.getMovie(movieId) : httpRequest(`/movies/${movieId}`),

  getMovieShows: (movieId, params) =>
    IS_MOCK_API
      ? mockApi.getMovieShows(movieId, params)
      : httpRequest(`/movies/${movieId}/shows`, { params }),

  getShowSeats: (showId) =>
    IS_MOCK_API
      ? mockApi.getShowSeats(showId)
      : httpRequest(`/shows/${showId}/seats`),

  // Customer Bookings & Payments
  lockSeats: (payload) =>
    IS_MOCK_API
      ? mockApi.lockSeats(payload)
      : httpRequest('/bookings/lock', { method: 'POST', body: payload }),

  confirmBooking: (bookingId, { simulateOutcome = 'SUCCESS', idempotencyKey }) =>
    IS_MOCK_API
      ? mockApi.confirmBooking(bookingId, { simulateOutcome, idempotencyKey })
      : httpRequest(`/bookings/${bookingId}/confirm`, {
          method: 'POST',
          headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
          body: { simulateOutcome },
        }),

  cancelBooking: (bookingId) =>
    IS_MOCK_API
      ? mockApi.cancelBooking(bookingId)
      : httpRequest(`/bookings/${bookingId}/cancel`, { method: 'POST' }),

  getMyBookings: () =>
    IS_MOCK_API ? mockApi.getMyBookings() : httpRequest('/bookings/my'),

  getTicket: (bookingId) =>
    IS_MOCK_API
      ? mockApi.getTicket(bookingId)
      : httpRequest(`/bookings/${bookingId}/ticket`),

  // Admin
  createMovie: (payload) =>
    IS_MOCK_API
      ? mockApi.createMovie(payload)
      : httpRequest('/admin/movies', { method: 'POST', body: payload }),

  updateMovie: (movieId, payload) =>
    IS_MOCK_API
      ? mockApi.updateMovie(movieId, payload)
      : httpRequest(`/admin/movies/${movieId}`, { method: 'PUT', body: payload }),

  deleteMovie: (movieId) =>
    IS_MOCK_API
      ? mockApi.deleteMovie(movieId)
      : httpRequest(`/admin/movies/${movieId}`, { method: 'DELETE' }),

  createCity: (payload) =>
    IS_MOCK_API
      ? mockApi.createCity(payload)
      : httpRequest('/admin/cities', { method: 'POST', body: payload }),

  getTheaters: () =>
    IS_MOCK_API ? mockApi.getTheaters() : httpRequest('/theaters'),

  createTheater: (payload) =>
    IS_MOCK_API
      ? mockApi.createTheater(payload)
      : httpRequest('/admin/theaters', { method: 'POST', body: payload }),

  deleteTheater: (theaterId) =>
    IS_MOCK_API
      ? mockApi.deleteTheater(theaterId)
      : httpRequest(`/admin/theaters/${theaterId}`, { method: 'DELETE' }),

  createScreen: (theaterId, payload) =>
    IS_MOCK_API
      ? mockApi.createScreen(theaterId, payload)
      : httpRequest(`/admin/theaters/${theaterId}/screens`, {
          method: 'POST',
          body: payload,
        }),

  getAdminShows: () =>
    IS_MOCK_API ? mockApi.getAdminShows() : httpRequest('/admin/shows'),

  createShow: (payload) =>
    IS_MOCK_API
      ? mockApi.createShow(payload)
      : httpRequest('/admin/shows', { method: 'POST', body: payload }),

  deleteShow: (showId) =>
    IS_MOCK_API
      ? mockApi.deleteShow(showId)
      : httpRequest(`/admin/shows/${showId}`, { method: 'DELETE' }),

  getAdminBookings: () =>
    IS_MOCK_API ? mockApi.getAdminBookings() : httpRequest('/admin/bookings'),
};
