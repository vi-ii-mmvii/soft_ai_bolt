import { useState } from 'react';
import { CalendarPlus, AlertCircle, CheckCircle2, Clock, DoorClosed, Users } from 'lucide-react';
import type { Room, Booking, ValidationResult } from '../types';
import { minutesToHHMM, hhmmToMinutes, durationLabel, validateBooking, OPENING_TIME } from '../lib/booking';

interface BookingFormProps {
  rooms: Room[];
  bookings: Booking[];
  nowMinutes: number;
  studentId: string;
  onBook: (start: number, end: number, roomId: string, spots: number) => void;
}

export default function BookingForm({ rooms, bookings, nowMinutes, studentId, onBook }: BookingFormProps) {
  const [roomId, setRoomId] = useState('');
  const [spotsStr, setSpotsStr] = useState('1');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const start = startTime ? hhmmToMinutes(startTime) : NaN;
  const end = endTime ? hhmmToMinutes(endTime) : NaN;
  const duration = !Number.isNaN(start) && !Number.isNaN(end) ? end - start : 0;
  const spots = Number.parseInt(spotsStr, 10);
  const selectedRoom = rooms.find((r) => r.id === roomId);

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();

    if (!studentId.trim()) {
      setError('Please enter your Student ID at the top of the page before booking.');
      return;
    }

    const res = validateBooking(start, end, roomId, spots, rooms, bookings, nowMinutes);

    if (!res.ok) {
      setError(res.reason ?? 'Unknown error.');
      return;
    }

    const room = rooms.find((r) => r.id === roomId)!;
    onBook(start, end, roomId, spots);
    setSuccess(
      `${room.name} booked for ${spots} ${spots === 1 ? 'spot' : 'spots'}: ${minutesToHHMM(start)}–${minutesToHHMM(end)} (${durationLabel(end - start)})`
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
        <CalendarPlus className="h-5 w-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-slate-800">Book a Room</h2>
        {spots > 1 && (
          <span className="ml-auto flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
            <Users className="h-3 w-3" />
            Group · {spots} spots
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
        {/* Room selector — single dropdown */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Room</label>
          <div className="relative">
            <DoorClosed className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={roomId}
              onChange={(e) => { setRoomId(e.target.value); clearMessages(); }}
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm text-slate-700 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select a room…</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id} disabled={r.blocked}>
                  {r.name} — {r.building} ({r.capacity} seats){r.blocked ? '  [BLOCKED]' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Number of spots */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Number of spots
            {selectedRoom && (
              <span className="ml-1 text-xs font-normal text-slate-400">(max {selectedRoom.capacity})</span>
            )}
          </label>
          <div className="relative">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="number"
              min={1}
              max={selectedRoom?.capacity ?? 999}
              value={spotsStr}
              onChange={(e) => { setSpotsStr(e.target.value); clearMessages(); }}
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm text-slate-700 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
        </div>

        {/* Time fields */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Start time</label>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="time"
                value={startTime}
                onChange={(e) => { setStartTime(e.target.value); clearMessages(); }}
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm text-slate-700 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">End time</label>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="time"
                value={endTime}
                onChange={(e) => { setEndTime(e.target.value); clearMessages(); }}
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm text-slate-700 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
        </div>

        {/* Duration hint */}
        {duration > 0 && (
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Duration: <span className="font-semibold text-slate-700">{durationLabel(duration)}</span>
            {duration > 120 && <span className="ml-2 font-semibold text-red-500">— exceeds 2 hr max</span>}
          </div>
        )}

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[.99]"
        >
          <CalendarPlus className="h-4 w-4" />
          Request Booking
        </button>

        {/* Single concise error alert */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Single concise success alert */}
        {success && (
          <div className="flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="font-medium">{success}</span>
          </div>
        )}

        {/* Operating hours note */}
        <p className="text-center text-[11px] text-slate-400">
          Bookings available from {minutesToHHMM(OPENING_TIME)} to 20:00 · Max 2 hours
        </p>
      </form>
    </div>
  );
}
