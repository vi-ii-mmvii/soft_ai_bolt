import { useState } from 'react';
import { Clock, Lock, DoorOpen, Trash2, User, Users } from 'lucide-react';
import type { Room, Booking } from '../types';
import { TIMELINE_START, TIMELINE_END } from '../data';
import { minutesToHHMM, durationLabel } from '../lib/booking';

interface TimelineProps {
  rooms: Room[];
  bookings: Booking[];
  nowMinutes: number;
  currentStudentId: string;
  onDeleteBooking: (id: string) => void;
}

const TOTAL = TIMELINE_END - TIMELINE_START;

function pct(min: number): string {
  return `${((min - TIMELINE_START) / TOTAL) * 100}%`;
}

const HOURS: number[] = [];
for (let h = TIMELINE_START; h <= TIMELINE_END; h += 60) HOURS.push(h);

interface LanedBooking {
  booking: Booking;
  lane: number;
}

function assignLanes(roomBookings: Booking[]): LanedBooking[] {
  const sorted = [...roomBookings].sort((a, b) => a.start - b.start);
  const laneEnds: number[] = [];
  return sorted.map((b) => {
    let lane = 0;
    while (lane < laneEnds.length && laneEnds[lane] > b.start) lane++;
    laneEnds[lane] = b.end;
    return { booking: b, lane };
  });
}

interface HoverInfo {
  booking: Booking;
  room: Room;
  x: number;
  y: number;
}

export default function Timeline({ rooms, bookings, nowMinutes, currentStudentId, onDeleteBooking }: TimelineProps) {
  const nowLeft = Math.min(Math.max(((nowMinutes - TIMELINE_START) / TOTAL) * 100, 0), 100);
  const [hovered, setHovered] = useState<HoverInfo | null>(null);
  const [unauthorizedMsg, setUnauthorizedMsg] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
        <Clock className="h-5 w-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-slate-800">Booking Timeline</h2>
        <span className="ml-auto text-sm text-slate-400">08:00 – 20:00</span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[700px] px-5 py-4">
          {/* Hour header */}
          <div className="relative mb-2 ml-32 h-6">
            {HOURS.map((h) => (
              <div key={h} className="absolute -translate-x-1/2 text-xs font-medium text-slate-400" style={{ left: pct(h) }}>
                {minutesToHHMM(h)}
              </div>
            ))}
          </div>

          {/* Room rows */}
          <div className="space-y-2">
            {rooms.map((room) => {
              const roomBookings = bookings.filter((b) => b.roomId === room.id);
              const laned = assignLanes(roomBookings);
              const maxLane = laned.reduce((mx, g) => Math.max(mx, g.lane), 0);
              const rowHeight = Math.max(48, (maxLane + 1) * 28 + 8);

              return (
                <div key={room.id} className="flex items-center gap-3">
                  {/* Room label */}
                  <div className="flex w-28 shrink-0 items-center gap-2">
                    {room.blocked ? (
                      <Lock className="h-4 w-4 shrink-0 text-red-500" />
                    ) : (
                      <DoorOpen className="h-4 w-4 shrink-0 text-blue-600" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-700">{room.name}</div>
                      <div className="truncate text-[11px] text-slate-400">{room.capacity} seats</div>
                    </div>
                  </div>

                  {/* Timeline track */}
                  <div className="relative flex-1 rounded-lg bg-slate-50 ring-1 ring-slate-100" style={{ height: `${rowHeight}px` }}>
                    {/* Hour gridlines */}
                    {HOURS.map((h) => (
                      <div
                        key={h}
                        className="absolute top-0 bottom-0 w-px bg-slate-200/70"
                        style={{ left: pct(h) }}
                      />
                    ))}

                    {/* Blocked overlay */}
                    {room.blocked && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-red-50/80">
                        <span className="text-xs font-semibold text-red-400">Blocked</span>
                      </div>
                    )}

                    {/* Booking blocks — stacked into lanes for overlapping bookings */}
                    {!room.blocked &&
                      laned.map(({ booking: b, lane }) => {
                        const top = 4 + lane * 28;
                        const isOwned = currentStudentId !== '' && b.bookedBy === currentStudentId;
                        const tooltipText = `${room.name} — ${room.building}\n${b.bookedBy} · ${b.spots} ${b.spots === 1 ? 'spot' : 'spots'}\n${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)} (${durationLabel(b.end - b.start)})`;
                        return (
                          <div
                            key={b.id}
                            className={`group/tt absolute flex items-center rounded-md text-white shadow-sm transition-all hover:shadow-md ${isOwned ? 'bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700' : 'bg-gradient-to-br from-slate-400 to-slate-500 hover:from-slate-500 hover:to-slate-600'}`}
                            style={{ left: pct(b.start), width: `max(24px, calc(${pct(b.end)} - ${pct(b.start)}))`, top: `${top}px`, height: '24px' }}
                            title={tooltipText}
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setHovered({ booking: b, room, x: rect.left + rect.width / 2, y: rect.top });
                            }}
                            onMouseLeave={() => setHovered(null)}
                          >
                            {/* Content area — padded right so delete button never overlaps */}
                            <div className="flex min-w-0 items-center overflow-hidden pl-2 pr-7">
                              <User className="h-3 w-3 shrink-0" />
                              <span className="ml-1 truncate text-[11px] font-semibold leading-tight">{b.bookedBy}</span>
                              <span className="ml-1.5 flex shrink-0 items-center gap-0.5 text-[10px] leading-tight opacity-80">
                                <Users className="h-2.5 w-2.5" />
                                {b.spots}
                              </span>
                              {isOwned && (
                                <span className="ml-1.5 shrink-0 rounded bg-white/25 px-1 text-[9px] font-bold leading-tight">YOU</span>
                              )}
                            </div>

                            {/* Delete button — only shown for bookings owned by current student */}
                            {isOwned && (
                              <button
                                onClick={() => onDeleteBooking(b.id)}
                                className="absolute right-1 top-1/2 -translate-y-1/2 hidden rounded bg-white/25 p-0.5 text-white transition hover:bg-white/50 group-hover/tt:flex"
                                title="Delete booking"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}

                            {/* Non-owned bookings show a lock on hover instead of delete */}
                            {!isOwned && currentStudentId !== '' && (
                              <button
                                onClick={() => setUnauthorizedMsg(`Unauthorized. You can only delete your own bookings. "${b.bookedBy}" owns this booking.`)}
                                className="absolute right-1 top-1/2 -translate-y-1/2 hidden rounded bg-white/20 p-0.5 text-white transition hover:bg-white/40 group-hover/tt:flex"
                                title="Not your booking"
                              >
                                <Lock className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Now marker */}
          <div className="relative mt-3 ml-32 h-4">
            <div className="absolute top-[-3.25rem] bottom-0 w-0.5 bg-red-500" style={{ left: `${nowLeft}%` }}>
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                Now {minutesToHHMM(nowMinutes)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unauthorized deletion alert */}
      {unauthorizedMsg && (
        <div className="mx-5 mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="font-medium">{unauthorizedMsg}</span>
          <button
            onClick={() => setUnauthorizedMsg(null)}
            className="ml-auto text-amber-400 transition hover:text-amber-600"
          >
            <span className="text-lg leading-none">&times;</span>
          </button>
        </div>
      )}

      {/* Custom tooltip — rendered at root level via fixed positioning so it's never clipped */}
      {hovered && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-slate-800 px-3 py-2 text-left text-xs text-white shadow-xl"
          style={{ left: `${hovered.x}px`, top: `${hovered.y - 8}px` }}
        >
          <div className="font-semibold text-blue-300">{hovered.room.name} — {hovered.room.building}</div>
          <div className="mt-0.5 text-white">{hovered.booking.bookedBy} · {hovered.booking.spots} {hovered.booking.spots === 1 ? 'spot' : 'spots'}</div>
          <div className="mt-0.5 text-slate-300">{minutesToHHMM(hovered.booking.start)} – {minutesToHHMM(hovered.booking.end)} ({durationLabel(hovered.booking.end - hovered.booking.start)})</div>
          <div className="absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-slate-800" />
        </div>
      )}
    </div>
  );
}
