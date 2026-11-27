export type Role = "student" | "admin";

export type BookingStatus = "confirmed" | "checked_in" | "cancelled" | "no_show" | "completed" | "cancelled_by_admin";

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  studentId?: string;
  department?: string;
  year?: number;
  blocked?: boolean;
  blockReason?: string;
  blockUntil?: string; // ISO date
  createdAt: string; // ISO
};

export type GuestSession = {
  id: string;
  mode: "guest";
  isAuthenticated: false;
  isGuest: true;
  createdAt: string;
};

export type AuthenticatedSession = {
  id: string;
  mode: "authenticated";
  isAuthenticated: true;
  isGuest: false;
  user: User;
  token: string;
  createdAt: string;
};

export type Session = GuestSession | AuthenticatedSession;

export type SlotTemplate = {
  id: string;
  turfId: string;
  weekday: number; // 0=Sun ... 6=Sat
  startTime: string; // HH:mm Asia/Kolkata
  endTime: string;   // HH:mm Asia/Kolkata
  order: number;
  enabled: boolean;
};

export type Turf = {
  id: string;
  name: string;
  description?: string;
  photoUrl?: string;
  amenities?: string[];
  openDays: number[]; // weekdays turf is open
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  id: string; // BK-YYYY-000001
  turfId: string;
  turfName?: string; // denormalized for display
  date: string; // YYYY-MM-DD Asia/Kolkata
  slotId: string;
  slotStart: string; // snapshot HH:mm
  slotEnd: string;   // snapshot HH:mm
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: BookingStatus;
  createdAt: string; // ISO
  cancelledAt?: string;
  cancelReason?: string;
  cancelledBy?: string; // admin id or "student"
  checkedInAt?: string;
  checkedInBy?: string;
};

export type SettingsEntry = {
  key: string;
  value: string | number | boolean;
};

export type BlockedSlot = {
  id: string;
  turfId: string;
  date?: string; // YYYY-MM-DD — if set, blocks whole date
  slotId?: string; // if set with date, blocks specific slot
  reason: string;
  blockedBy: string;
  blockedAt: string; // ISO
};

export type AuditLog = {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValue?: string;
  newValue?: string;
  reason?: string;
  createdAt: string; // ISO
};

export type Notification = {
  id: string;
  userId: string;
  type: "booking_confirmed" | "booking_cancelled" | "booking_moved" | "slot_blocked" | "no_show_recorded" | "suspension_started" | "suspension_ended";
  title: string;
  body: string;
  bookingId?: string;
  read: boolean;
  createdAt: string; // ISO
};
