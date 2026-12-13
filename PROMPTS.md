# Planned prompts: Event Ticket Booking System

These are questions to ask while building. This is a to-do list, not AI chat history.

## Setup
- [ ] Which is better for TDD in this project: Node.js with JavaScript or with TypeScript?
- [ ] PostgreSQL or MongoDB for events and bookings, and why?
- [ ] Do I need a separate Service/Repository layer for this kata, or is a Controller-only structure with injected Prisma client better?
- [ ] How should I configure `tsconfig.json` and `tsx` so `node:test` works smoothly with ESM imports?

## Database
- [ ] Design tables for User, Event and Booking from these requirements.
- [ ] How do I keep the event code unique and return a clear error for duplicates?
- [ ] Should `ticketPrice` and `totalPrice` use `Decimal` in Prisma, and how do I store the price at booking time?
- [ ] What `onDelete` behavior should `Booking -> Event` use when an admin deletes an event?
- [ ] How do I write a Prisma seed script for a default admin account and sample upcoming events?

## Backend with TDD
- [ ] Write failing tests for register and login with JWT. Don't write the code yet.
- [ ] Should I use refresh tokens or a single JWT with 24h expiry for this kata?
- [ ] How do I allow only admins to add, update and delete events, and add seats?
- [ ] How can I refactor repeated email, password, price, and date checks into shared validation helpers?
- [ ] Write tests for listing upcoming events and searching by name, venue, category, date range and price range.
- [ ] How should date-range search handle date-only `endDate` strings (e.g. `2026-12-20`) so events later that day are included?
- [ ] How do I restrict event creation and updates so managers cannot set an event date/time in the past?
- [ ] How do I add pagination (`page`, `limit`, `totalPages`) to `GET /api/events` and `GET /api/events/search`?
- [ ] Write tests for booking: invalid ticket count, sold out and past event.
- [ ] How do I stop overbooking when two users book the last seat together?
- [ ] What happens if a stale JWT belongs to a deleted user when booking—how do I return `401` instead of a `500` foreign-key error?
- [ ] Write tests for "My Bookings" and for cancelling: only the owner, only before the event starts, never twice.

## Frontend
- [ ] Set up React with TypeScript and Tailwind.
- [ ] How should I configure Axios interceptors and `AuthContext` to attach the JWT and handle `401` responses automatically?
- [ ] How do I build a `ProtectedRoute` component that checks both authentication and `ADMIN` role?
- [ ] Suggest a unique design for an event dashboard with search and filters.
- [ ] When should the Book and Cancel buttons be disabled or hidden, and how do I test it?
- [ ] How do I stop users from typing a ticket count higher than `seatsAvailable` (e.g., typing `50` when only `5` seats remain) and disable `+`/`-` steppers at bounds?
- [ ] How do I build the Admin event modal to support both creating and editing an existing event without allowing past dates?
- [ ] How do I mock Axios, `AuthContext`, and `react-router-dom` in Vitest + React Testing Library?

## Submission
- [ ] What should my README include for setup, screenshots, test report and "My AI Usage"?
- [ ] How do I run coverage reports for both `node:test` and `vitest` and summarize them in `TEST_REPORT.md`?
- [ ] How do I verify my `Red -> Green -> Refactor` commit history and `Co-authored-by` trailers before pushing to GitHub?

- [ ] How do I run coverage reports for both `node:test` and `vitest` and summarize them in `TEST_REPORT.md`?
- [ ] How do I verify my `Red -> Green -> Refactor` commit history and `Co-authored-by` trailers before pushing to GitHub?