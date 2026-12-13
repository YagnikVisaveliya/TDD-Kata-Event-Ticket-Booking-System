# AI Prompt History

> **Note for Reviewers:** The complete, raw, un-summarised AI session export is stored in [`prompts/session-transcript.jsonl`](./prompts/session-transcript.jsonl) (with database credentials and local usernames redacted). This `PROMPTS.md` provides a structured index of the prompts used across this project.

---

## Session 1 — Requirement Analysis, Architecture & Database Setup

**Prompt:**
> `https://github.com/YagnikVisaveliya/TDD-Kata-Car-Dealership-Inventory-System`
> `i need to implement a project using TDD and make sure first analyze the requirment all the thing and then analize the git previous prokect which is also devlop using TDD and red green refect and also according to that commit in git first right red code and commit and then green commit and then refect and commit so implement event booking accoring to that and technology is also same as above repo project same thing but according to reuirment`
> *(Attached: `TDD Kata: Event Ticket Booking System` PDF + Neon PostgreSQL connection string)*

**Response summary:**
- Analyzed the Event Ticket Booking System PDF requirements (`Auth`, `Events`, `Bookings`, and all business rules: unique `eventCode`, whole-number ticket counts, no past-event bookings, booking total price & status record, owner-only pre-start cancellation returning seats).
- Analyzed the reference repository's technology stack and TDD structure: Node.js + TypeScript + Express v5 + PostgreSQL + Prisma v7 (`@prisma/adapter-pg`) + `node:test` + `supertest` on the backend, and React 19 + TypeScript + Vite + Tailwind CSS v4 + Vitest + React Testing Library on the frontend.
- Designed the Prisma schema (`User`, `Event`, `Booking` with `Role` and `BookingStatus` enums), generated the Prisma client, and applied migration `20261212113824_init` to Neon PostgreSQL.

---

## Session 2 — Backend TDD Workflow (Auth, Events & Bookings API)

**Prompt:**
> `according to red green or refector alos commit in github`

**Response summary:**
- Executed strict **Red → Green → Refactor** commit cycles and pushed each milestone to `origin/main` with `Co-authored-by: Gemini <gemini@users.noreply.github.com>` trailers:
  1. **Express App & Health Check:** `[RED]` integration tests for `/health`, CORS, and 404 → `[GREEN]` Express app & `ApiResponse` helper.
  2. **Authentication & RBAC:** `[RED]` unit tests for `registerController` and `loginController` → `[GREEN]` bcrypt hashing + JWT issuance → `[REFACTOR]` extracted shared helpers in `server/src/utils/validation.ts` → `[RED]`/`[GREEN]` for `authMiddleware`, `adminMiddleware`, and `/api/auth` integration tests.
  3. **Events CRUD & Search:** `[RED]`/`[GREEN]` for `createEventController` (unique `eventCode` `409`), `getEventsController` (upcoming events + pagination), `searchEventsController` (`name`, `venue`, `category`, date range, price range), `updateEventController`, and `deleteEventController` → `[REFACTOR]` extracted `parsePagination` and `fetchPaginatedEvents` → `[RED]`/`[GREEN]` `/api/events` integration tests.
  4. **Bookings & Seat Management:** `[RED]`/`[GREEN]` for `bookEventController` (Prisma `$transaction` with atomic conditional seat decrement, whole-number ticket validation, past-event guard, `totalPrice` calculation), `addSeatsController`, `getMyBookingsController`, and `cancelBookingController` (ownership `403`, double-cancel `400`, pre-start check, atomic seat restoration) → `[RED]`/`[GREEN]` `/api/bookings` and `/api/events/:id/book` & `/add-seats` integration tests.

---

## Session 3 — Frontend Setup & TDD Implementation (React + Vite + Tailwind)

*(Driven from Session 1's full-stack specification following the same Red → Green discipline)*

**Response summary:**
- Initialized the React + TypeScript + Vite + Tailwind CSS v4 + Vitest workspace in `client/`.
- Built in `[RED]` → `[GREEN]` cycles:
  1. **Auth Layer:** `axiosInstance` (JWT request/response interceptors), `authEvents`, `api/auth.ts`, `AuthContext`, `ProtectedRoute`, `LoginPage`, `RegisterPage`, `NotFoundPage`, and `App` routing.
  2. **Events & Bookings UI:** `api/events.ts`, `api/bookings.ts`, `Navbar`, `Pagination`, `SearchBar` (name, venue, category, date range, price range), `EventCard` (book selector disabled when sold out or started; admin Edit/Delete/Add Seats), `EventForm`, `DashboardPage`, and `MyBookingsPage` (cancel button restricted to confirmed upcoming bookings).
- Fixed controlled number input clearing in `EventCard` and defensive array handling in `MyBookingsPage` surfaced during Vitest runs, and generated `TEST_REPORT.md` + `README.md`.

---

## Session 4 — UI & Validation Refinements

**Prompt:**
> `IN BOOKING TIME IF I INCRESE COUNT ONE BY ONE THEN IT NOT INCREASE IF SEAT IS NOT MORE THEN COUNT AND IF I MANUALLY WRITE THEN GOT INTERNAL SERVER ERROR SO INSTED OF THAT DON'T WRITE THAT COUTN`
> *(Attached screenshot showing `50` entered on a `5 seats available` event)*

**Response summary:**
- Added `[RED]` tests in `EventCard.test.tsx` and `booking.controller.test.ts` before implementing `[GREEN]` fixes:
  - Replaced unrestricted numeric typing in `EventCard` with `-` / `+` stepper buttons and an input guard (`handleTicketChange`) that rejects `0`, non-digits, and counts exceeding `seatsAvailable` (showing `"Maximum N seats available"` instead of allowing `50` to be entered).
  - Added a `tx.user.findUnique` check inside `bookEventController` so stale JWTs return `401` instead of a Prisma foreign-key `500` error.

---

**Prompt:**
> `IN ADD SEAT AND ADD EVENT BUTTON I SHOW DOUBLE + SIGN`

**Response summary:**
- Updated button role assertions in `EventCard.test.tsx` and `DashboardPage.test.tsx` (`[RED]`), then removed the redundant literal `+ ` text from the **Add Seats** (`EventCard.tsx`) and **Add Event** (`DashboardPage.tsx`) buttons that already render `<Plus />` icons (`[GREEN]`).

---

**Prompt:**
> `when i insert event that time that allow to add previous date so that time give restriction manager can add after current time`

**Response summary:**
- Added `[RED]` tests in `event.controller.test.ts` and `EventForm.test.tsx`, then implemented `[GREEN]` validation:
  - Backend: `createEventController` and `updateEventController` reject any `dateTime <= new Date()` with `400 Bad Request`.
  - Frontend: `EventForm` sets `min={minDateTimeLocal}` on `<input type="datetime-local">` and validates on change/submit so past dates/times are blocked with `"Event date & time must be after the current time."`.

---

## Session 5 — Prompt History Documentation

**Prompt:**
> `i need this type of promp.md` *(referencing `PROMPTS.md` format from the Car Dealership project)*

**Response summary:**
- Created `PROMPTS.md` at the repository root documenting the session prompts and outcomes while preserving the complete un-summarised raw export in `prompts/session-transcript.jsonl` per the assessment policy.
