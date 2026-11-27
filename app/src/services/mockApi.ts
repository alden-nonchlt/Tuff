/**
 * Karpagam Campus Turf — MockApi (Phase 1).
 * Implements src/services/api.ts using device-local AsyncStorage.
 * Enforces src/rules.ts on every write. Screens never import this directly.
 *
 * Phase 2: delete/replace this file with an HTTP client; the api.ts interface
 * and all screens stay unchanged.
 */

import { Api } from "./api";
import { storage } from "./storage";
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
  AuthenticatedSession,
  GuestSession,
  Session,
} from "../types";
import {
  ACTIVE_STATUSES,
  canBook,
  canCancel,
  canCheckIn,
  generateBookingId,
  getNow,
  getSlotsForTurfWeekday,
  isNoShow,
} from "../rules";
import {
  DEFAULT_SETTINGS,
  DEFAULT_SLOTS,
  DEFAULT_TURFS,
  TEST_ACCOUNTS,
} from "../config";

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

const USERS_KEY = "users";
const TURFS_KEY = "turfs";
const SLOTS_KEY = "slots";
const SETTINGS_KEY = "settings";
const BOOKINGS_KEY = "bookings";
const BLOCKS_KEY = "blocked_slots";
const AUDIT_KEY = "audit_log";
const NOTIFICATIONS_KEY = "notifications";
const SESSION_KEY = "session";
const SEQUENCE_KEY = "booking_sequence";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function nowIso(): string {
  return getNow().toISOString();
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

async function getJson<T>(key: string, fallback: T | null = null): Promise<T> {
  const v = await storage.get<T | null>(key);
  return v ?? fallback ?? ([] as unknown as T);
}

async function setJson<T>(key: string, value: T): Promise<void> {
  await storage.set(key, value);
}

function pushAudit(
  adminId: string,
  adminName: string,
  action: string,
  entityType: string,
  entityId: string,
  oldValue?: string,
  newValue?: string,
  reason?: string
): Promise<void> {
  const log: AuditLog = {
    id: uid(),
    adminId,
    adminName,
    action,
    entityType,
    entityId,
    oldValue,
    newValue,
    reason,
    createdAt: nowIso(),
  };
  return (async () => {
    const logs = await getJson<AuditLog[]>(AUDIT_KEY, null);
    logs.push(log);
    await setJson(AUDIT_KEY, logs);
  })();
}

function addNotification(
  userId: string,
  n: Omit<Notification, "id" | "createdAt" | "userId" | "read">
): Promise<void> {
  const notif: Notification = {
    ...n,
    id: uid(),
    userId,
    createdAt: nowIso(),
    read: false,
  };
  return (async () => {
    const list = await getJson<Notification[]>(NOTIFICATIONS_KEY, null);
    list.push(notif);
    await setJson(NOTIFICATIONS_KEY, list);
  })();
}

function isActive(status: BookingStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}

// ---------------------------------------------------------------------------
// Seed initialization (runs once on first load)
// ---------------------------------------------------------------------------

async function ensureSeeded(): Promise<void> {
  const [existingTurfs, existingSlots, existingSettings, bookings, blocks, audit, notifications, sequence] = await Promise.all([
    storage.get<Turf[]>(TURFS_KEY),
    storage.get<SlotTemplate[]>(SLOTS_KEY),
    storage.get<SettingsEntry[]>(SETTINGS_KEY),
    storage.get<Booking[]>(BOOKINGS_KEY),
    storage.get<BlockedSlot[]>(BLOCKS_KEY),
    storage.get<AuditLog[]>(AUDIT_KEY),
    storage.get<Notification[]>(NOTIFICATIONS_KEY),
    storage.get<number>(SEQUENCE_KEY),
  ]);

  // Repair public demo data without overwriting existing user bookings/settings.
  if (!existingTurfs) {
    const turfs = [...DEFAULT_TURFS].map((t) => ({
      ...t,
      openDays: [...t.openDays],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }));
    await setJson<Turf[]>(TURFS_KEY, turfs);
  }

  // Seed default slots for all weekdays on all turfs
  if (!existingSlots) {
    const slots: SlotTemplate[] = [];
    [...DEFAULT_TURFS].forEach((t) => {
      for (let weekday = 0; weekday < 7; weekday++) {
        [...DEFAULT_SLOTS].forEach((s, i) => {
          slots.push({
            id: `slot-${t.id}-${weekday}-${i}`,
            turfId: t.id,
            weekday,
            startTime: s.startTime,
            endTime: s.endTime,
            order: i,
            enabled: true,
          });
        });
      }
    });
    await setJson<SlotTemplate[]>(SLOTS_KEY, slots);
  }

  if (!existingSettings) {
    const settings: SettingsEntry[] = Object.entries(DEFAULT_SETTINGS).map(([k, v]) => ({ key: k, value: v }));
    await setJson<SettingsEntry[]>(SETTINGS_KEY, settings);
  }
  if (!bookings) await setJson<Booking[]>(BOOKINGS_KEY, []);
  if (!blocks) await setJson<BlockedSlot[]>(BLOCKS_KEY, []);
  if (!audit) await setJson<AuditLog[]>(AUDIT_KEY, []);
  if (!notifications) await setJson<Notification[]>(NOTIFICATIONS_KEY, []);
  if (sequence === null) await setJson<number>(SEQUENCE_KEY, 1);
}

async function ensureTestAccounts(): Promise<User[]> {
  const users = await storage.get<User[]>(USERS_KEY);
  if (users?.length) return users;
  const seeded = [...TEST_ACCOUNTS].map((u) => ({ ...u, createdAt: nowIso() }));
  await setJson<User[]>(USERS_KEY, seeded);
  return seeded;
}

async function getSettingsMap(): Promise<Record<string, SettingsEntry["value"]>> {
  const list = await getJson<SettingsEntry[]>(SETTINGS_KEY, null);
  const map: Record<string, SettingsEntry["value"]> = {};
  list.forEach((s) => {
    map[s.key] = s.value;
  });
  return map;
}

// ---------------------------------------------------------------------------
// MockApi class
// ---------------------------------------------------------------------------

export class MockApi implements Api {
  private initialized = false;
  private initializing: Promise<void> | null = null;

  private async init(): Promise<void> {
    if (this.initialized) return;
    if (!this.initializing) {
      this.initializing = ensureSeeded().then(() => {
        this.initialized = true;
      }).catch((error) => {
        this.initializing = null;
        throw error;
      });
    }
    await this.initializing;
  }

  async loginWithGoogle(): Promise<{ user: User; token: string }> {
    await this.init();
    const users = await ensureTestAccounts();

    // Phase 1: simulate Google Sign-In account picker with test accounts.
    // In Phase 2, this will call @react-native-google-signin/google-signin
    // and then sign in with Firebase Auth using the returned ID token.
    if (!users || users.length === 0) {
      throw new Error("No accounts available. Please contact the sports office.");
    }

    // Default to the first student account for auto sign-in in Phase 1 mock.
    // A real implementation would show a native Google account chooser here.
    const user = users[0];

    // Mock Firebase-shaped ID token
    const token = `mock_firebase_id_token_${user.id}_${Date.now()}`;
    await setJson(SESSION_KEY, { mode: "authenticated", userId: user.id, token, createdAt: nowIso() });
    return { user, token };
  }

  async loginWithTestAdmin(): Promise<{ user: User; token: string }> {
    await this.init();
    const users = await ensureTestAccounts();
    const user = users.find((item) => item.role === "admin");
    if (!user) throw new Error("The Phase 1 staff test account is unavailable.");
    const token = `mock_admin_test_token_${user.id}_${Date.now()}`;
    await setJson(SESSION_KEY, { mode: "authenticated", userId: user.id, token, createdAt: nowIso() });
    return { user, token };
  }

  async createGuestSession(): Promise<GuestSession> {
    // Guest access only initializes local demo data; it never invokes Firebase or network auth.
    await this.init();
    const session: GuestSession = {
      id: `guest-${uid()}`,
      mode: "guest",
      isAuthenticated: false,
      isGuest: true,
      createdAt: nowIso(),
    };
    await setJson(SESSION_KEY, session);
    return session;
  }

  async getSession(): Promise<Session | null> {
    await this.init();
    const stored = await storage.get<GuestSession | { mode?: string; userId: string; token: string; createdAt?: string; loggedInAt?: string }>(SESSION_KEY);
    if (!stored) return null;
    if (stored.mode === "guest" && "isGuest" in stored && stored.isGuest) return stored;

    if ("userId" in stored && stored.userId && stored.token) {
      const users = await getJson<User[]>(USERS_KEY, null);
      const user = users.find((entry) => entry.id === stored.userId);
      if (!user) {
        await storage.remove(SESSION_KEY);
        return null;
      }
      const session: AuthenticatedSession = {
        id: user.id,
        mode: "authenticated",
        isAuthenticated: true,
        isGuest: false,
        user,
        token: stored.token,
        createdAt: stored.createdAt ?? stored.loggedInAt ?? nowIso(),
      };
      return session;
    }
    await storage.remove(SESSION_KEY);
    return null;
  }

  async logout(): Promise<void> {
    await storage.remove(SESSION_KEY);
  }

  async currentUser(): Promise<{ user: User } | { error: "not_authenticated" }> {
    const session = await this.getSession();
    return session?.mode === "authenticated" ? { user: session.user } : { error: "not_authenticated" };
  }

  // ---------------------------------------------------------------------------
  // Turfs
  // ---------------------------------------------------------------------------

  async getTurfs(): Promise<Turf[]> {
    await this.init();
    return getJson<Turf[]>(TURFS_KEY, null);
  }

  async getTurf(id: string): Promise<Turf | null> {
    await this.init();
    const turfs = await getJson<Turf[]>(TURFS_KEY, null);
    return turfs.find((t) => t.id === id) ?? null;
  }

  // ---------------------------------------------------------------------------
  // Slots
  // ---------------------------------------------------------------------------

  async getSlotsForTurf(turfId: string): Promise<SlotTemplate[]> {
    await this.init();
    const slots = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    return slots.filter((s) => s.turfId === turfId);
  }

  async getSlotsForTurfWeekday(turfId: string, weekday: number): Promise<SlotTemplate[]> {
    await this.init();
    const slots = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    return slots.filter(
      (s) => s.turfId === turfId && s.weekday === weekday && s.enabled
    );
  }

  async getBookedSlotIds(turfId: string, date: string): Promise<string[]> {
    await this.init();
    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    return [...new Set(bookings
      .filter((booking) => booking.turfId === turfId && booking.date === date && isActive(booking.status))
      .map((booking) => booking.slotId))];
  }

  private async requireStudentSession(): Promise<AuthenticatedSession> {
    const session = await this.getSession();
    if (!session || session.mode !== "authenticated" || session.user.role !== "student") {
      throw new Error("Sign in with your verified college email to continue.");
    }
    return session;
  }

  private async requireAdminSession(): Promise<AuthenticatedSession> {
    const session = await this.getSession();
    if (!session || session.mode !== "authenticated" || session.user.role !== "admin") {
      throw new Error("Admin access required.");
    }
    return session;
  }

  // ---------------------------------------------------------------------------
  // Bookings (student)
  // ---------------------------------------------------------------------------

  async getMyBookings(): Promise<Booking[]> {
    await this.init();
    const session = await this.requireStudentSession();
    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    return bookings
      .filter((b) => b.studentId === session.user.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async getBooking(id: string): Promise<Booking | null> {
    await this.init();
    const session = await this.requireStudentSession();
    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    return bookings.find((b) => b.id === id && b.studentId === session.user.id) ?? null;
  }

  async createBooking(input: {
    turfId: string;
    date: string;
    slotId: string;
  }): Promise<{ booking: Booking; qrData: string }> {
    await this.init();
    const session = await this.requireStudentSession();
    const user = session.user;

    const turfs = await getJson<Turf[]>(TURFS_KEY, null);
    const turf = turfs.find((t) => t.id === input.turfId);
    if (!turf) throw new Error("Turf not found.");

    const slots = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    const slot = slots.find((s) => s.id === input.slotId && s.turfId === input.turfId);
    if (!slot) throw new Error("Slot not found.");

    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const blocked = await getJson<BlockedSlot[]>(BLOCKS_KEY, null);
    const settings = await getSettingsMap();

    const eligible = canBook({
      user,
      turf,
      date: input.date,
      slot,
      bookings,
      blockedSlots: blocked,
      settings,
    });
    if (!eligible.allowed) throw new Error(eligible.reason);

    const year = new Date(input.date + "T00:00:00+05:30").getUTCFullYear();
    const seq = (await getJson<number>(SEQUENCE_KEY, 1)) as number;
    const bookingId = generateBookingId(year, seq);
    await setJson<number>(SEQUENCE_KEY, seq + 1);

    const booking: Booking = {
      id: bookingId,
      turfId: input.turfId,
      turfName: turf.name,
      date: input.date,
      slotId: input.slotId,
      slotStart: slot.startTime,
      slotEnd: slot.endTime,
      studentId: user.id,
      studentName: user.name,
      studentEmail: user.email,
      status: "confirmed",
      createdAt: nowIso(),
    };

    const all = await getJson<Booking[]>(BOOKINGS_KEY, null);
    all.push(booking);
    await setJson<Booking[]>(BOOKINGS_KEY, all);

    await pushAudit(
      user.id,
      user.name,
      "create_booking",
      "booking",
      booking.id,
      undefined,
      `${turf.name} • ${input.date} • ${slot.startTime}-${slot.endTime}`,
      "Student booking"
    );

    await addNotification(user.id, {
      type: "booking_confirmed",
      title: "Booking confirmed",
      body: `${bookingId} — ${turf.name}, ${input.date}, ${slot.startTime}-${slot.endTime}`,
      bookingId: booking.id,
    });

    return { booking, qrData: bookingId };
  }

  async cancelBooking(bookingId: string): Promise<Booking> {
    await this.init();
    const session = await this.requireStudentSession();

    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");
    if (booking.studentId !== session.user.id) throw new Error("Not your booking.");

    const settings = await getSettingsMap();
    const allowed = canCancel(booking, settings);
    if (!allowed.allowed) throw new Error(allowed.reason);

    booking.status = "cancelled";
    booking.cancelledAt = nowIso();
    booking.cancelledBy = "student";
    booking.cancelReason = "Student cancellation";

    const all = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const idx = all.findIndex((b) => b.id === bookingId);
    all[idx] = booking;
    await setJson<Booking[]>(BOOKINGS_KEY, all);

    const users = await getJson<User[]>(USERS_KEY, null);
    const user = users.find((u) => u.id === session.user.id);
    await pushAudit(
      session.user.id,
      user?.name ?? "student",
      "cancel_booking",
      "booking",
      booking.id,
      undefined,
      "cancelled by student",
      "Student cancellation within cutoff"
    );

    await addNotification(booking.studentId, {
      type: "booking_cancelled",
      title: "Booking cancelled",
      body: `${booking.id} — ${booking.turfName}, ${booking.date}, ${booking.slotStart}-${booking.slotEnd}`,
      bookingId: booking.id,
    });

    return booking;
  }

  // ---------------------------------------------------------------------------
  // Admin: turfs
  // ---------------------------------------------------------------------------

  async createTurf(turf: Omit<Turf, "id" | "createdAt" | "updatedAt">): Promise<Turf> {
    await this.init();
    await this.requireAdminSession();
    const created: Turf = {
      ...turf,
      id: uid(),
      openDays: [...turf.openDays],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    const all = await getJson<Turf[]>(TURFS_KEY, null);
    all.push(created);
    await setJson<Turf[]>(TURFS_KEY, all);
    return created;
  }

  async updateTurf(id: string, patch: Partial<Turf>): Promise<Turf> {
    await this.init();
    await this.requireAdminSession();
    const all = await getJson<Turf[]>(TURFS_KEY, null);
    const idx = all.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error("Turf not found.");
    const old = all[idx];
    const updated: Turf = { ...old, ...patch, updatedAt: nowIso() };
    all[idx] = updated;
    await setJson<Turf[]>(TURFS_KEY, all);
    return updated;
  }

  async deleteTurf(id: string): Promise<void> {
    await this.init();
    await this.requireAdminSession();
    const all = await getJson<Turf[]>(TURFS_KEY, null);
    await setJson<Turf[]>(TURFS_KEY, all.filter((t) => t.id !== id));
  }

  async setTurfEnabled(id: string, enabled: boolean): Promise<Turf> {
    return this.updateTurf(id, { enabled });
  }

  // ---------------------------------------------------------------------------
  // Admin: slots
  // ---------------------------------------------------------------------------

  async createSlot(slot: Omit<SlotTemplate, "id">): Promise<SlotTemplate> {
    await this.init();
    await this.requireAdminSession();
    const created: SlotTemplate = { ...slot, id: uid() };
    const all = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    all.push(created);
    await setJson<SlotTemplate[]>(SLOTS_KEY, all);
    return created;
  }

  async updateSlot(id: string, patch: Partial<SlotTemplate>): Promise<SlotTemplate> {
    await this.init();
    await this.requireAdminSession();
    const all = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error("Slot not found.");
    const updated: SlotTemplate = { ...all[idx], ...patch };
    all[idx] = updated;
    await setJson<SlotTemplate[]>(SLOTS_KEY, all);
    return updated;
  }

  async deleteSlot(id: string): Promise<void> {
    await this.init();
    await this.requireAdminSession();
    const all = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    await setJson<SlotTemplate[]>(SLOTS_KEY, all.filter((s) => s.id !== id));
  }

  // ---------------------------------------------------------------------------
  // Admin: bookings
  // ---------------------------------------------------------------------------

  async getAllBookings(filters?: {
    date?: string;
    turfId?: string;
    studentId?: string;
    status?: BookingStatus;
    search?: string;
  }): Promise<Booking[]> {
    await this.init();
    await this.requireAdminSession();
    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    return bookings.filter((b) => {
      if (filters?.date && b.date !== filters.date) return false;
      if (filters?.turfId && b.turfId !== filters.turfId) return false;
      if (filters?.studentId && b.studentId !== filters.studentId) return false;
      if (filters?.status && b.status !== filters.status) return false;
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        if (
          !b.studentName.toLowerCase().includes(q) &&
          !b.turfName?.toLowerCase().includes(q) &&
          !b.id.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }

  async adminCreateBooking(input: {
    turfId: string;
    studentId: string;
    date: string;
    slotId: string;
    reason: string;
  }): Promise<Booking> {
    await this.init();
    const session = await this.requireAdminSession();

    const users = await getJson<User[]>(USERS_KEY, null);
    const student = users.find((u) => u.id === input.studentId);
    if (!student) throw new Error("Student not found.");

    const turfs = await getJson<Turf[]>(TURFS_KEY, null);
    const turf = turfs.find((t) => t.id === input.turfId);
    if (!turf) throw new Error("Turf not found.");

    const slots = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    const slot = slots.find((s) => s.id === input.slotId && s.turfId === input.turfId);
    if (!slot) throw new Error("Slot not found.");

    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const blocked = await getJson<BlockedSlot[]>(BLOCKS_KEY, null);
    const settings = await getSettingsMap();

    const eligible = canBook({
      user: student,
      turf,
      date: input.date,
      slot,
      bookings,
      blockedSlots: blocked,
      settings,
    });
    if (!eligible.allowed) throw new Error(eligible.reason);

    const year = new Date(input.date + "T00:00:00+05:30").getUTCFullYear();
    const seq = (await getJson<number>(SEQUENCE_KEY, 1)) as number;
    const bookingId = generateBookingId(year, seq);
    await setJson<number>(SEQUENCE_KEY, seq + 1);

    const booking: Booking = {
      id: bookingId,
      turfId: input.turfId,
      turfName: turf.name,
      date: input.date,
      slotId: input.slotId,
      slotStart: slot.startTime,
      slotEnd: slot.endTime,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      status: "confirmed",
      createdAt: nowIso(),
    };

    const all = await getJson<Booking[]>(BOOKINGS_KEY, null);
    all.push(booking);
    await setJson<Booking[]>(BOOKINGS_KEY, all);

    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "admin_create_booking",
      "booking",
      booking.id,
      undefined,
      `${turf.name} • ${input.date} • ${slot.startTime}-${slot.endTime}`,
      input.reason
    );

    await addNotification(student.id, {
      type: "booking_confirmed",
      title: "Booking created by admin",
      body: `${bookingId} — ${turf.name}, ${input.date}, ${slot.startTime}-${slot.endTime}`,
      bookingId: booking.id,
    });

    return booking;
  }

  async adminCancelBooking(bookingId: string, reason: string): Promise<Booking> {
    await this.init();
    const session = await this.requireAdminSession();

    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");

    booking.status = "cancelled_by_admin";
    booking.cancelledAt = nowIso();
    booking.cancelledBy = session.user.id;
    booking.cancelReason = reason;

    const all = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const idx = all.findIndex((b) => b.id === bookingId);
    all[idx] = booking;
    await setJson<Booking[]>(BOOKINGS_KEY, all);

    const users = await getJson<User[]>(USERS_KEY, null);
    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "admin_cancel_booking",
      "booking",
      booking.id,
      undefined,
      "cancelled by admin",
      reason
    );

    await addNotification(booking.studentId, {
      type: "booking_cancelled",
      title: "Booking cancelled by admin",
      body: `${booking.id} — ${booking.turfName}, ${booking.date}. Reason: ${reason}`,
      bookingId: booking.id,
    });

    return booking;
  }

  async adminMoveBooking(
    bookingId: string,
    newTurfId: string,
    newDate: string,
    newSlotId: string,
    reason: string
  ): Promise<Booking> {
    await this.init();
    const session = await this.requireAdminSession();

    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error("Booking not found.");

    const users = await getJson<User[]>(USERS_KEY, null);
    const student = users.find((u) => u.id === booking.studentId);
    if (!student) throw new Error("Student not found.");

    const turfs = await getJson<Turf[]>(TURFS_KEY, null);
    const turf = turfs.find((t) => t.id === newTurfId);
    if (!turf) throw new Error("Turf not found.");

    const slots = await getJson<SlotTemplate[]>(SLOTS_KEY, null);
    const slot = slots.find((s) => s.id === newSlotId && s.turfId === newTurfId);
    if (!slot) throw new Error("Slot not found.");

    const blocked = await getJson<BlockedSlot[]>(BLOCKS_KEY, null);
    const settings = await getSettingsMap();

    const eligible = canBook({
      user: student,
      turf,
      date: newDate,
      slot,
      bookings,
      blockedSlots: blocked,
      settings,
    });
    if (!eligible.allowed) throw new Error(eligible.reason);

    const old = { ...booking };
    booking.turfId = newTurfId;
    booking.turfName = turf.name;
    booking.date = newDate;
    booking.slotId = newSlotId;
    booking.slotStart = slot.startTime;
    booking.slotEnd = slot.endTime;

    const all = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const idx = all.findIndex((b) => b.id === bookingId);
    all[idx] = booking;
    await setJson<Booking[]>(BOOKINGS_KEY, all);

    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "admin_move_booking",
      "booking",
      booking.id,
      `${old.turfName} • ${old.date} • ${old.slotStart}-${old.slotEnd}`,
      `${turf.name} • ${newDate} • ${slot.startTime}-${slot.endTime}`,
      reason
    );

    await addNotification(student.id, {
      type: "booking_moved",
      title: "Booking moved",
      body: `${booking.id} moved to ${turf.name}, ${newDate}, ${slot.startTime}-${slot.endTime}`,
      bookingId: booking.id,
    });

    return booking;
  }

  // ---------------------------------------------------------------------------
  // Admin: blocks
  // ---------------------------------------------------------------------------

  async getBlockedSlots(): Promise<BlockedSlot[]> {
    await this.init();
    return getJson<BlockedSlot[]>(BLOCKS_KEY, null);
  }

  async createBlockedSlot(input: {
    turfId: string;
    date?: string;
    slotId?: string;
    reason: string;
  }): Promise<BlockedSlot> {
    await this.init();
    const session = await this.requireAdminSession();

    const block: BlockedSlot = {
      id: uid(),
      turfId: input.turfId,
      date: input.date,
      slotId: input.slotId,
      reason: input.reason,
      blockedBy: session.user.id,
      blockedAt: nowIso(),
    };

    const all = await getJson<BlockedSlot[]>(BLOCKS_KEY, null);
    all.push(block);
    await setJson<BlockedSlot[]>(BLOCKS_KEY, all);

    const users = await getJson<User[]>(USERS_KEY, null);
    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "create_block",
      "blocked_slot",
      block.id,
      undefined,
      input.reason,
      input.reason
    );

    // Cancel affected bookings
    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    for (const b of bookings) {
      const matchesTurf = b.turfId === input.turfId;
      const matchesDate = input.date ? b.date === input.date : true;
      const matchesSlot = input.slotId ? b.slotId === input.slotId : true;
      if (matchesTurf && matchesDate && matchesSlot && isActive(b.status)) {
        b.status = "cancelled_by_admin";
        b.cancelledAt = nowIso();
        b.cancelledBy = session.user.id;
        b.cancelReason = `Blocked: ${input.reason}`;
        await addNotification(b.studentId, {
          type: "slot_blocked",
          title: "Booking cancelled (blocked)",
          body: `${b.id} — ${b.turfName}, ${b.date}. Reason: ${input.reason}`,
          bookingId: b.id,
        });
      }
    }
    await setJson<Booking[]>(BOOKINGS_KEY, bookings);

    return block;
  }

  async deleteBlockedSlot(id: string): Promise<void> {
    await this.init();
    await this.requireAdminSession();
    const all = await getJson<BlockedSlot[]>(BLOCKS_KEY, null);
    await setJson<BlockedSlot[]>(BLOCKS_KEY, all.filter((b) => b.id !== id));
  }

  // ---------------------------------------------------------------------------
  // Admin: settings
  // ---------------------------------------------------------------------------

  async getSettings(): Promise<SettingsEntry[]> {
    await this.init();
    await this.requireAdminSession();
    return getJson<SettingsEntry[]>(SETTINGS_KEY, null);
  }

  async updateSetting(
    key: string,
    value: string | number | boolean
  ): Promise<SettingsEntry> {
    await this.init();
    await this.requireAdminSession();
    const all = await getJson<SettingsEntry[]>(SETTINGS_KEY, null);
    const idx = all.findIndex((s) => s.key === key);
    if (idx === -1) {
      const entry: SettingsEntry = { key, value };
      all.push(entry);
    } else {
      all[idx] = { ...all[idx], value };
    }
    await setJson<SettingsEntry[]>(SETTINGS_KEY, all);
    return all.find((s) => s.key === key)!;
  }

  // ---------------------------------------------------------------------------
  // Admin: students
  // ---------------------------------------------------------------------------

  async getStudents(filters?: {
    search?: string;
    blocked?: boolean;
  }): Promise<User[]> {
    await this.init();
    await this.requireAdminSession();
    const users = await getJson<User[]>(USERS_KEY, null);
    return users.filter((u) => {
      if (u.role === "admin") return false;
      if (filters?.blocked !== undefined && u.blocked !== filters.blocked) return false;
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        if (
          !u.name.toLowerCase().includes(q) &&
          !u.email.toLowerCase().includes(q) &&
          !u.studentId?.toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }

  async blockStudent(
    studentId: string,
    reason: string,
    until?: string
  ): Promise<User> {
    await this.init();
    const session = await this.requireAdminSession();

    const all = await getJson<User[]>(USERS_KEY, null);
    const idx = all.findIndex((u) => u.id === studentId);
    if (idx === -1) throw new Error("Student not found.");

    const old = all[idx];
    all[idx] = { ...old, blocked: true, blockReason: reason, blockUntil: until };
    await setJson<User[]>(USERS_KEY, all);

    const users = await getJson<User[]>(USERS_KEY, null);
    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "block_student",
      "user",
      studentId,
      undefined,
      `blocked until ${until ?? "indefinite"}`,
      reason
    );

    await addNotification(studentId, {
      type: "suspension_started",
      title: "Booking paused",
      body: `Your booking access is paused. Reason: ${reason}${until ? ` until ${until}` : ""}`,
    });

    return all[idx];
  }

  async unblockStudent(studentId: string): Promise<User> {
    await this.init();
    const session = await this.requireAdminSession();

    const all = await getJson<User[]>(USERS_KEY, null);
    const idx = all.findIndex((u) => u.id === studentId);
    if (idx === -1) throw new Error("Student not found.");

    all[idx] = {
      ...all[idx],
      blocked: false,
      blockReason: undefined,
      blockUntil: undefined,
    };
    await setJson<User[]>(USERS_KEY, all);

    const users = await getJson<User[]>(USERS_KEY, null);
    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "unblock_student",
      "user",
      studentId,
      undefined,
      "unblocked",
      "Admin unblock"
    );

    await addNotification(studentId, {
      type: "suspension_ended",
      title: "Booking access restored",
      body: "You can book turfs again.",
    });

    return all[idx];
  }

  async getStudentHistory(studentId: string): Promise<{
    bookings: Booking[];
    noShows: number;
  }> {
    await this.init();
    await this.requireAdminSession();
    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const studentBookings = bookings.filter((b) => b.studentId === studentId);
    const noShows = studentBookings.filter((b) => b.status === "no_show").length;
    return { bookings: studentBookings, noShows };
  }

  // ---------------------------------------------------------------------------
  // Admin: QR check-in
  // ---------------------------------------------------------------------------

  async scanQr(qrData: string): Promise<{
    booking: Booking;
    checkedInAt: string;
  }> {
    await this.init();
    const session = await this.requireAdminSession();

    const bookings = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const booking = bookings.find((b) => b.id === qrData);
    if (!booking) throw new Error("Invalid QR code.");

    const settings = await getSettingsMap();
    const allowed = canCheckIn(booking, settings);
    if (!allowed.allowed) throw new Error(allowed.reason);

    booking.status = "checked_in";
    booking.checkedInAt = nowIso();
    booking.checkedInBy = session.user.id;

    const all = await getJson<Booking[]>(BOOKINGS_KEY, null);
    const idx = all.findIndex((b) => b.id === booking.id);
    all[idx] = booking;
    await setJson<Booking[]>(BOOKINGS_KEY, all);

    const users = await getJson<User[]>(USERS_KEY, null);
    const admin = session.user;
    await pushAudit(
      session.user.id,
      admin?.name ?? "admin",
      "qr_checkin",
      "booking",
      booking.id,
      undefined,
      "checked in",
      "QR check-in at turf gate"
    );

    return { booking, checkedInAt: booking.checkedInAt };
  }

  // ---------------------------------------------------------------------------
  // Admin: audit log
  // ---------------------------------------------------------------------------

  async getAuditLog(limit?: number): Promise<AuditLog[]> {
    await this.init();
    await this.requireAdminSession();
    const logs = await getJson<AuditLog[]>(AUDIT_KEY, null);
    const sorted = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return limit ? sorted.slice(0, limit) : sorted;
  }

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------

  async getNotifications(): Promise<Notification[]> {
    await this.init();
    const session = await this.requireStudentSession();
    const list = await getJson<Notification[]>(NOTIFICATIONS_KEY, null);
    return list
      .filter((n) => n.userId === session.user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async markNotificationRead(id: string): Promise<void> {
    await this.init();
    const session = await this.requireStudentSession();
    const list = await getJson<Notification[]>(NOTIFICATIONS_KEY, null);
    const n = list.find((x) => x.id === id && x.userId === session.user.id);
    if (n) {
      n.read = true;
      await setJson<Notification[]>(NOTIFICATIONS_KEY, list);
    }
  }
}

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------

let instance: MockApi | null = null;
export function getApi(): MockApi {
  if (!instance) instance = new MockApi();
  return instance;
}

// Type assertion: MockApi must satisfy the Api interface.
const _check: Api = getApi();
