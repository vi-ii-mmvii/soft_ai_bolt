import { describe, it, expect } from 'vitest';
import { validateBooking, hhmmToMinutes, minutesToHHMM, durationLabel, OPENING_TIME } from './booking';
import type { Room, Booking } from '../types';

const rooms: Room[] = [
  { id: 'r1', name: 'Room A', building: 'Main', capacity: 6, blocked: false },
  { id: 'r2', name: 'Room B', building: 'Main', capacity: 2, blocked: true },
];

const bookings: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 600, end: 720, bookedBy: 'S100', spots: 4 },
  { id: 'b2', roomId: 'r1', start: 840, end: 900, bookedBy: 'S200', spots: 2 },
];

const NOW = 480; // 08:00

const validate = (start: number, end: number, roomId = 'r1', spots = 1) =>
  validateBooking(start, end, roomId, spots, rooms, bookings, NOW);

describe('AC1 — time boundaries', () => {
  it('rejects a start before opening time (09:00)', () => {
    expect(validate(539, 600).ok).toBe(false);
  });

  it('accepts a booking starting exactly at opening time', () => {
    expect(validate(OPENING_TIME, OPENING_TIME + 60).ok).toBe(true);
  });

  it('rejects a start not strictly after now', () => {
    expect(validate(600, 660).ok).toBe(true);
    expect(validate(NOW, NOW + 60).ok).toBe(false);
    expect(validate(NOW - 30, NOW + 30).ok).toBe(false);
  });

  it('rejects start equal to end', () => {
    const res = validate(600, 600);
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/same/i);
  });

  it('rejects end before start', () => {
    const res = validate(660, 600);
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/after start/i);
  });
});

describe('AC2 — maximum duration of 120 minutes', () => {
  it('accepts exactly 120 minutes', () => {
    expect(validate(600, 720).ok).toBe(true);
  });

  it('rejects 121 minutes', () => {
    const res = validate(600, 721);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('Unavailable: Booking duration cannot exceed 120 minutes (2 hours maximum).');
  });
});

describe('AC3 — blocked rooms are rejected', () => {
  it('rejects a blocked room even with a valid window', () => {
    const res = validate(600, 660, 'r2');
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/blocked/i);
  });
});

describe('AC4 — overlap rules', () => {
  it('rejects an overlap with no capacity left', () => {
    const res = validate(660, 780, 'r1', 3); // overlaps 600-720, only 2 spots remain
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/remaining/i);
  });

  it('allows touching endpoints (end === existing.start)', () => {
    expect(validate(720, 840).ok).toBe(true);
  });

  it('allows touching endpoints (start === existing.end)', () => {
    expect(validate(780, 840).ok).toBe(true); // ends exactly when b2 starts
  });

  it('allows sharing a slot when capacity remains', () => {
    const partial: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 720, bookedBy: 'S100', spots: 2 },
    ];
    const res = validateBooking(600, 720, 'r1', 2, rooms, partial, NOW);
    expect(res.ok).toBe(true);
  });
});

describe('input validation', () => {
  it('requires a room selection', () => {
    expect(validate(600, 660, '').ok).toBe(false);
  });

  it('rejects an unknown room', () => {
    expect(validate(600, 660, 'nope').ok).toBe(false);
  });

  it('rejects non-positive spots', () => {
    expect(validate(600, 660, 'r1', 0).ok).toBe(false);
  });

  it('rejects spots above room capacity', () => {
    const res = validate(600, 660, 'r1', 7);
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/capacity/i);
  });

  it('rejects zero or negative attendees with the strict group-size guard', () => {
    const zero = validate(600, 660, 'r1', 0);
    expect(zero.ok).toBe(false);
    expect(zero.reason).toMatch(/minimum 1 student/i);

    const negative = validate(600, 660, 'r1', -3);
    expect(negative.ok).toBe(false);
    expect(negative.reason).toMatch(/minimum 1 student/i);
  });
});

describe('time helpers', () => {
  it('converts minutes to HH:MM', () => {
    expect(minutesToHHMM(540)).toBe('09:00');
    expect(minutesToHHMM(720)).toBe('12:00');
  });

  it('converts HH:MM to minutes', () => {
    expect(hhmmToMinutes('09:00')).toBe(540);
    expect(hhmmToMinutes('23:59')).toBe(1439);
  });

  it('formats duration labels', () => {
    expect(durationLabel(45)).toBe('45 min');
    expect(durationLabel(60)).toBe('1 hr');
    expect(durationLabel(90)).toBe('1 hr 30 min');
  });
});

describe('drift guard — nowAnchor', () => {
  it('verifies a booking using a custom nowAnchor timestamp', () => {
    // Pin an anchor and derive nowMinutes from it so the validation uses the
    // same captured instant instead of recalculating Date.now() mid-run.
    const anchor = Date.now();
    const nowMin = Math.floor((anchor / 60000) % 1440);
    const start = nowMin + 120;
    const end = start + 60;
    const res = validateBooking(start, end, 'r1', 1, rooms, bookings, nowMin, anchor);
    expect(res.ok).toBe(true);
  });
});
