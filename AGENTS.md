# AGENTS.md - Repository Instructions for Smart Campus Checker

## Project Purpose & Scope
This repository hosts the **Smart Campus Room Availability Checker**, a responsive single-page web application (React, Vite, TypeScript, Tailwind CSS) that evaluates room availability against strict temporal and operational criteria using fictional data.

- **Scope:** The system supports lightweight, ID-based booking: users enter a Student ID, create bookings (which are tagged with that ID), and may delete only their own bookings. There are no passwords, no real authentication, no external backend, and no payment processing. Data lives in-memory (single-page scope).

## Core Architectural & Engineering Rules
1. **Separation of Concerns:** Keep core domain logic (`canBook` / `validateBooking` evaluation) completely pure, deterministic, and isolated in dedicated modules (`src/lib/booking.ts`), decoupled from React UI components.
2. **Minimal & Justified Patterns:** Use at most 1–2 justified design patterns (e.g., Module Pattern for pure rule isolation; Adapter Pattern for normalizing legacy or external input payload structures). Do NOT introduce unneeded factories, singletons, or complex class hierarchies.
3. **Data Immutability:** Never mutate input arrays or booking fixture objects. Always treat incoming parameters as read-only.
4. **Ownership Rule:** A booking may only be deleted by the user whose Student ID exactly matches the booking's `bookedBy` value. Never expose delete actions for other users' bookings.
5. **Preserve Acceptance Criteria (AC1–AC6):**
   - **AC1:** Time boundaries `0 <= start < end <= 1440` and `start > now`.
   - **AC2:** Maximum continuous duration is 120 minutes (`end - start <= 120`).
   - **AC3:** Instantly reject blocked rooms (`room.blocked === true`).
   - **AC4:** Reject overlapping bookings; touching endpoints (`start === existing.end` or `end === existing.start`) are explicitly allowed.
   - **AC5:** Clear binary decision (Available / Unavailable) with descriptive diagnostic reasons.
   - **AC6:** Mobile-first responsive UI with clear user feedback banners, hover tooltips, and visible ownership indicators.

## Verification & Build Commands
- **Install Dependencies:** `npm install`
- **Run Development Server:** `npm run dev`
- **Type Check:** `npm run typecheck`
- **Build Production Bundle:** `npm run build`

## Instructions for AI Agents
- Read this `AGENTS.md` file before proposing or applying code changes.
- Do NOT rewrite entire components when fixing an issue; make targeted, minimal diffs.
- Run `npm run build` (and `npm run typecheck`) after changes to confirm the project compiles.
