import type { Room, Booking } from './types';

export const rooms: Room[] = [
  { id: 'A101', name: 'A-101', building: 'Arts Block A', capacity: 40, blocked: false },
  { id: 'A102', name: 'A-102', building: 'Arts Block A', capacity: 30, blocked: true },
  { id: 'B201', name: 'B-201', building: 'Science Block B', capacity: 25, blocked: false },
  { id: 'B202', name: 'B-202', building: 'Science Block B', capacity: 60, blocked: false },
  { id: 'C301', name: 'C-301', building: 'Engineering Block C', capacity: 50, blocked: false },
];

export const initialBookings: Booking[] = [
  { id: 'b1', roomId: 'A101', start: 600, end: 660, bookedBy: 'Dr. Chen', spots: 10 },
  { id: 'b2', roomId: 'A101', start: 720, end: 780, bookedBy: 'Study Group', spots: 15 },
  { id: 'b3', roomId: 'B201', start: 540, end: 600, bookedBy: 'Prof. Iyer', spots: 20 },
  { id: 'b4', roomId: 'B201', start: 720, end: 840, bookedBy: 'Robotics Club', spots: 25 },
  { id: 'b5', roomId: 'B202', start: 660, end: 720, bookedBy: 'TA Session', spots: 30 },
  { id: 'b6', roomId: 'C301', start: 570, end: 630, bookedBy: 'Seminar', spots: 40 },
  { id: 'b7', roomId: 'C301', start: 780, end: 840, bookedBy: 'Workshop', spots: 35 },
];

export const TIMELINE_START = 480; // 08:00
export const TIMELINE_END = 1200; // 20:00
export const MAX_DURATION = 120; // 2 hours in minutes
