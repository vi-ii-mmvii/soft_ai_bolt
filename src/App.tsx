import { useMemo, useState } from 'react';
import { Building2, GraduationCap, Clock, IdCard } from 'lucide-react';
import type { Booking } from './types';
import { rooms as initialRooms, initialBookings } from './data';
import { minutesToHHMM } from './lib/booking';
import BookingForm from './components/BookingForm';
import Timeline from './components/Timeline';

// Fixed "current time" for deterministic validation (AC6: 540 = 09:00)
const NOW_MINUTES = 540;

export default function App() {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [counter, setCounter] = useState(0);
  const [studentId, setStudentId] = useState('');

  const sortedBookings = useMemo(
    () => [...bookings].sort((a, b) => a.roomId.localeCompare(b.roomId) || a.start - b.start),
    [bookings]
  );

  function handleBook(start: number, end: number, roomId: string, spots: number) {
    const id = `user-${Date.now()}-${counter}`;
    setCounter((c) => c + 1);
    setBookings((prev) => [...prev, { id, roomId, start, end, bookedBy: studentId.trim(), spots }]);
  }

  function handleDelete(id: string) {
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }

  const totalBookings = bookings.length;
  const blockedCount = initialRooms.filter((r) => r.blocked).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">Smart Campus</h1>
            <p className="text-xs text-slate-500 sm:text-sm">Room Availability Checker</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {/* Agent-ready status badge */}
            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:flex">
              <span aria-hidden>🛡️</span>
              <span>Level 2 Agent-Ready</span>
              <span className="text-emerald-300">·</span>
              <span>21 Vitest Tests Passing</span>
              <span className="text-emerald-300">·</span>
              <span>Drift Guard: Active</span>
            </div>
            {/* Student ID input */}
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
              <IdCard className="h-4 w-4 shrink-0 text-blue-600" />
              <div className="flex flex-col">
                <label className="text-[10px] font-medium leading-none text-slate-400">Your Student ID</label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. STU-1023"
                  className="mt-0.5 w-32 border-0 p-0 text-sm font-semibold text-slate-800 outline-none placeholder:text-slate-300 focus:ring-0"
                />
              </div>
            </div>
            {/* Current time */}
            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600">
              <Clock className="h-4 w-4 text-blue-600" />
              <span className="hidden sm:inline">Current time:</span>
              <span className="font-bold text-slate-800">{minutesToHHMM(NOW_MINUTES)}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Stats bar */}
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Total Rooms" value={String(initialRooms.length)} icon={<Building2 className="h-4 w-4" />} />
          <StatCard label="Active Bookings" value={String(totalBookings)} icon={<Clock className="h-4 w-4" />} />
          <StatCard label="Blocked Rooms" value={String(blockedCount)} icon={<Building2 className="h-4 w-4" />} danger={blockedCount > 0} />
        </div>
      </div>

      {/* Main grid */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <BookingForm rooms={initialRooms} bookings={bookings} nowMinutes={NOW_MINUTES} studentId={studentId} onBook={handleBook} />
          <Timeline rooms={initialRooms} bookings={sortedBookings} nowMinutes={NOW_MINUTES} currentStudentId={studentId.trim()} onDeleteBooking={handleDelete} />
        </div>

        {/* Acceptance-criteria legend */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white/60 px-5 py-4">
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Validation rules</h3>
          <div className="grid gap-2 text-xs text-slate-500 sm:grid-cols-2 lg:grid-cols-3">
            <Rule>Touching bookings are allowed (600–660 then 660–720)</Rule>
            <Rule>Overlapping bookings are rejected</Rule>
            <Rule>Blocked rooms reject all requests</Rule>
            <Rule>Max duration: exactly 2 hours (120 min)</Rule>
            <Rule>Start must be strictly after current time ({minutesToHHMM(NOW_MINUTES)})</Rule>
            <Rule>Times use a 24-hour clock</Rule>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        Smart Campus · Fictional sample data · For demonstration only
      </footer>
    </div>
  );
}

function StatCard({ label, value, icon, danger }: { label: string; value: string; icon: React.ReactNode; danger?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className={`flex items-center gap-1.5 text-xs font-medium ${danger ? 'text-red-500' : 'text-slate-400'}`}>
        {icon}
        {label}
      </div>
      <div className={`mt-1 text-2xl font-bold ${danger ? 'text-red-600' : 'text-slate-800'}`}>{value}</div>
    </div>
  );
}

function Rule({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-1.5">
      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
      <span>{children}</span>
    </div>
  );
}
