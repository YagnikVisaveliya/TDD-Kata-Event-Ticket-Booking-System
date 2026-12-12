# Test Report — EventPulse (Event Ticket Booking System)

## Summary

| Layer | Runner | Test Files / Suites | Passed | Failed | Coverage |
| --- | --- | --- | --- | --- | --- |
| Backend (`server/`) | `node --import tsx --test` | 17 suites | 70 | 0 | 97.89% lines / 85.96% branches |
| Frontend (`client/`) | `vitest run --coverage` (v8) | 13 files | 30 | 0 | 88.59% lines / 81.08% branches |
| **Total** | — | **30 suites/files** | **100** | **0** | — |

---

## Backend Test Suite (`server/`)

Command executed:
```bash
npm run test:coverage
```

### Suite Breakdown (70 / 70 Passing)
- `tests/app.test.ts` — Express `/health`, CORS preflight headers, 404 JSON fallback (3 tests)
- `tests/controller/auth.controller.test.ts` — Registration validation, duplicate email 409, JWT login, invalid credentials (9 tests)
- `tests/middleware/auth.middleware.test.ts` — Missing header, invalid Bearer format, expired/invalid JWT, valid payload attachment (4 tests)
- `tests/middleware/admin.middleware.test.ts` — Missing user 403, non-admin 403, admin pass-through (3 tests)
- `tests/controller/event.controller.test.ts` — Create event validation, unique `eventCode` 409, future `dateTime` restriction, upcoming event pagination, multi-filter search, partial updates, deletion (19 tests)
- `tests/controller/booking.controller.test.ts` — Transactional ticket booking, whole-number ticket validation, past event rejection, seat limit check, stale user `401` check, admin `add-seats`, `getMyBookings`, transactional cancellation with owner/double-cancel/start-time guards (15 tests)
- `tests/router/auth.router.test.ts` — Live PostgreSQL integration tests for `/api/auth/register` & `/api/auth/login` (4 tests)
- `tests/router/event.routes.test.ts` — Live PostgreSQL integration tests for `/api/events` CRUD & `/api/events/search` with RBAC (7 tests)
- `tests/router/booking.routes.test.ts` — Live PostgreSQL integration tests for `/api/events/:id/book`, `/add-seats`, `/api/bookings/me`, `/api/bookings/:id/cancel` (6 tests)

### Backend Coverage Summary
| File | Line % | Branch % | Funcs % |
| --- | --- | --- | --- |
| `src/app.ts` | 90.24% | 100.00% | 75.00% |
| `src/config/prisma.ts` | 100.00% | 100.00% | 100.00% |
| `src/controllers/auth.controller.ts` | 95.54% | 78.26% | 100.00% |
| `src/controllers/event.controller.ts` | 90.73% | 72.45% | 100.00% |
| `src/controllers/booking.controller.ts` | 88.24% | 66.00% | 100.00% |
| `src/middleware/admin.middleware.ts` | 100.00% | 100.00% | 100.00% |
| `src/middleware/auth.middleware.ts` | 94.59% | 90.00% | 100.00% |
| `src/routes/*.ts` | 100.00% | 100.00% | 100.00% |
| `src/utils/api-response.ts` | 100.00% | 100.00% | 100.00% |
| `src/utils/validation.ts` | 95.35% | 90.91% | 100.00% |
| **All files** | **97.89%** | **85.96%** | **96.21%** |

---

## Frontend Test Suite (`client/`)

Command executed:
```bash
npx vitest run --coverage
```

### Suite Breakdown (30 / 30 Passing)
- `src/test/api/auth.test.ts` — `loginApi`, `registerApi` (2 tests)
- `src/test/api/events.test.ts` — `getEvents`, `searchEvents`, `createEvent`, `updateEvent`, `deleteEvent`, `bookEvent`, `addSeats` (4 tests)
- `src/test/api/bookings.test.ts` — `getMyBookings`, `cancelBooking` (2 tests)
- `src/test/context/AuthContext.test.tsx` — Cookie-backed login, register, logout state transitions (3 tests)
- `src/test/components/ProtectedRoute.test.tsx` — Unauthenticated redirect, authenticated render, role guard (3 tests)
- `src/test/components/Pagination.test.tsx` — Boundary button states and page switching (2 tests)
- `src/test/components/SearchBar.test.tsx` — Filter submission and reset callback (1 test)
- `src/test/components/EventCard.test.tsx` — Ticket quantity booking, max-seats input guard & stepper disable states, sold-out & started button disable states, admin Edit/Delete/Add Seats controls (5 tests)
- `src/test/components/EventForm.test.tsx` — Event creation payload submission & past dateTime rejection (2 tests)
- `src/test/pages/AuthPages.test.tsx` — Login and Register form submissions (2 tests)
- `src/test/pages/DashboardPage.test.tsx` — Upcoming events rendering & role-conditional `+ Add Event` button (2 tests)
- `src/test/pages/MyBookingsPage.test.tsx` — Confirmed/cancelled/past booking cancel button eligibility & cancellation action (1 test)
- `src/test/App.test.tsx` — Default `/login` route rendering (1 test)

### Build Verification
- `server`: `npm run build` (`prisma generate && tsc`) — Passed with 0 errors.
- `client`: `npm run build` (`tsc -b && vite build`) — Passed with 0 errors.
