/**
 * Karpagam Campus Turf — data API contract.
 *
 * HARD RULE: screens/components import ONLY from this file. They never touch
 * storage, HTTP, or business rules directly.
 *
 * Phase 1: implemented by MockApi (device-local). Phase 2: replaced by an
 * HTTP client hitting the Spring Boot server at API_BASE_URL. Screens do not
 * change between phases.
 */

import {
  User,
  Turf,
  SlotTemplate,
  Booking,
  BookingStatus,
  SettingsEntry,
  BlockedSlot,
  AuditLog,
  Notification,
  GuestSession,
  Session,
} from "../types";

// ---------------------------------------------------------------------------
// Auth / session
// ---------------------------------------------------------------------------

export type LoginResult = {
  user: User;
  token: string; // opaque session token (JWT-shaped in Phase 2)
};

export type CurrentUserResult = { user: User } | { error: "not_authenticated" };

export interface Api {
  // Auth
  loginWithGoogle(): Promise<LoginResult>;
  /** Phase 1 seeded staff account for exercising guarded admin screens. */
  loginWithTestAdmin(): Promise<LoginResult>;
  createGuestSession(): Promise<GuestSession>;
  getSession(): Promise<Session | null>;
  logout(): Promise<void>;
  currentUser(): Promise<CurrentUserResult>;

  // Turfs
  getTurfs(): Promise<Turf[]>;
  getTurf(id: string): Promise<Turf | null>;

  // Slots
  getSlotsForTurf(turfId: string): Promise<SlotTemplate[]>;
  getSlotsForTurfWeekday(turfId: string, weekday: number): Promise<SlotTemplate[]>;
  getBookedSlotIds(turfId: string, date: string): Promise<string[]>;

  // Bookings (student)
  getMyBookings(): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | null>;
  createBooking(input: {
    turfId: string;
    date: string; // YYYY-MM-DD
    slotId: string;
  }): Promise<{ booking: Booking; qrData: string }>;
  cancelBooking(bookingId: string): Promise<Booking>;

  // Admin: turfs
  createTurf(turf: Omit<Turf, "id" | "createdAt" | "updatedAt">): Promise<Turf>;
  updateTurf(id: string, patch: Partial<Turf>): Promise<Turf>;
  deleteTurf(id: string): Promise<void>;
  setTurfEnabled(id: string, enabled: boolean): Promise<Turf>;

  // Admin: slots
  createSlot(slot: Omit<SlotTemplate, "id">): Promise<SlotTemplate>;
  updateSlot(id: string, patch: Partial<SlotTemplate>): Promise<SlotTemplate>;
  deleteSlot(id: string): Promise<void>;

  // Admin: bookings
  getAllBookings(filters?: {
    date?: string;
    turfId?: string;
    studentId?: string;
    status?: BookingStatus;
    search?: string;
  }): Promise<Booking[]>;
  adminCreateBooking(input: {
    turfId: string;
    studentId: string;
    date: string;
    slotId: string;
    reason: string;
  }): Promise<Booking>;
  adminCancelBooking(bookingId: string, reason: string): Promise<Booking>;
  adminMoveBooking(
    bookingId: string,
    newTurfId: string,
    newDate: string,
    newSlotId: string,
    reason: string
  ): Promise<Booking>;

  // Admin: blocks
  getBlockedSlots(): Promise<BlockedSlot[]>;
  createBlockedSlot(input: {
    turfId: string;
    date?: string;
    slotId?: string;
    reason: string;
  }): Promise<BlockedSlot>;
  deleteBlockedSlot(id: string): Promise<void>;

  // Admin: settings
  getSettings(): Promise<SettingsEntry[]>;
  updateSetting(key: string, value: string | number | boolean): Promise<SettingsEntry>;

  // Admin: students
  getStudents(filters?: { search?: string; blocked?: boolean }): Promise<User[]>;
  blockStudent(studentId: string, reason: string, until?: string): Promise<User>;
  unblockStudent(studentId: string): Promise<User>;
  getStudentHistory(studentId: string): Promise<{ bookings: Booking[]; noShows: number }>;

  // Admin: QR check-in
  scanQr(qrData: string): Promise<{ booking: Booking; checkedInAt: string }>;

  // Admin: audit log
  getAuditLog(limit?: number): Promise<AuditLog[]>;

  // Notifications
  getNotifications(): Promise<Notification[]>;
  markNotificationRead(id: string): Promise<void>;
}

// Re-export getApi singleton so screens import from api.ts interface
export { getApi } from "./mockApi";
