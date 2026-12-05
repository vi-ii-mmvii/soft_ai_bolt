import type { Room, Booking, ValidationResult } from '../types';

export const OPENING_TIME = 540; // 09:00 AM in minutes

export function minutesToHHMM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function durationLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

/**
 * Validation runs checks in strict priority order, stopping at the first error:
 *   1. Valid value (room selected + spots valid within capacity)
 *   2. Start time limit (operating hours from 09:00)
 *   3. Time equality (start == end)
 *   4. Chronological (end before start)
 * Then proceeds to blocked / now / max duration / overlap checks.
 */
export function validateBooking(
  start: number,
  end: number,
  roomId: string,
  spots: number,
  rooms: Room[],
  bookings: Booking[],
  nowMinutes: number,
  nowAnchor: number = Date.now()
): ValidationResult {
  // 1. VALID VALUE ERROR
  if (!roomId) {
    return { ok: false, reason: 'Please select a room.' };
  }
  const room = rooms.find((r) => r.id === roomId);
  if (!room) {
    return { ok: false, reason: 'Selected room does not exist.' };
  }
  if (room.blocked) {
    return { ok: false, reason: `${room.name} is globally blocked and cannot be booked.` };
  }
  if (!Number.isFinite(spots) || spots <= 0) {
    return { ok: false, reason: 'Valid group size required (minimum 1 student)' };
  }
  if (spots > room.capacity) {
    return { ok: false, reason: `Number of spots (${spots}) exceeds ${room.name}'s capacity of ${room.capacity}.` };
  }

  // Drift guard: pin a single reference timestamp for all future-time comparisons
  const anchorStamp = nowAnchor;

  // 2. START TIME LIMIT ERROR (operating hours from 09:00)
  if (Number.isNaN(start)) {
    return { ok: false, reason: 'Please enter a valid start time.' };
  }
  if (start < OPENING_TIME) {
    return { ok: false, reason: `Bookings are only allowed from ${minutesToHHMM(OPENING_TIME)} onwards (campus operating hours).` };
  }

  // 3. TIME EQUALITY ERROR
  if (Number.isNaN(end)) {
    return { ok: false, reason: 'Please enter a valid end time.' };
  }
  if (start === end) {
    return { ok: false, reason: 'Start time and end time cannot be the same.' };
  }

  // 4. CHRONOLOGICAL ERROR
  if (end < start) {
    return { ok: false, reason: 'End time must be after start time.' };
  }

  // AC6 – Starts now or in the past.
  // nowMinutes is the caller-supplied current time (in minutes); when it is not
  // finite we fall back to the pinned nowAnchor (epoch ms) so every future-time
  // comparison resolves against a single captured instant instead of
  // recalculating Date.now() mid-execution.
  const effectiveNow = Number.isFinite(nowMinutes)
    ? nowMinutes
    : Math.floor((anchorStamp / 60000) % 1440);
  if (start <= effectiveNow) {
    return { ok: false, reason: `Start time must be strictly after the current time (${minutesToHHMM(effectiveNow)}).` };
  }

  // AC5 – Max duration 2 hours
  const duration = end - start;
  if (duration > 120) {
    return { ok: false, reason: 'Unavailable: Booking duration cannot exceed 120 minutes (2 hours maximum).' };
  }

  // Capacity-based overlap: multiple groups can share a room at the same time
  // as long as the total spots booked during the overlapping window don't exceed capacity.
  const overlapping = bookings.filter(
    (b) => b.roomId === roomId && start < b.end && end > b.start
  );
  const bookedSpots = overlapping.reduce((sum, b) => sum + b.spots, 0);
  const remaining = room.capacity - bookedSpots;

  if (spots > remaining) {
    return {
      ok: false,
      reason: `Cannot book ${spots} spots in room ${room.name} from ${minutesToHHMM(start)} to ${minutesToHHMM(end)}. Only ${remaining} ${remaining === 1 ? 'spot is' : 'spots are'} remaining.`,
    };
  }

  return { ok: true };
}
