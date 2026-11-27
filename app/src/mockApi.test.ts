import { describe, expect, it } from "./test-helpers";
import { MockApi } from "./services/mockApi";

async function expectFailure(action: () => Promise<unknown>, text: string) {
  try {
    await action();
  } catch (error) {
    expect(error instanceof Error ? error.message : String(error)).toContain(text);
    return;
  }
  throw new Error(`Expected action to fail with: ${text}`);
}

describe("MockApi guest session", () => {
  it("creates a guest session and seeds public turf data without an account", async () => {
    const api = new MockApi();
    const session = await api.createGuestSession();

    expect(session.mode).toBe("guest");
    expect(session.isGuest).toBe(true);
    expect(session.isAuthenticated).toBe(false);
    expect((await api.getSession())?.mode).toBe("guest");
    expect((await api.getTurfs()).length).toBe(3);
    expect((await api.getSlotsForTurf("turf-1")).length).toBe(42);
  });

  it("persists guest mode across API instances and clears it on logout", async () => {
    const firstApi = new MockApi();
    const original = await firstApi.getSession();
    const reopenedApi = new MockApi();
    const restored = await reopenedApi.getSession();

    expect(original?.mode).toBe("guest");
    expect(restored?.mode).toBe("guest");
    await reopenedApi.logout();
    expect(await reopenedApi.getSession()).toBe(null);
  });

  it("replaces a guest session with a seeded student session on sign in", async () => {
    const api = new MockApi();
    await api.createGuestSession();
    const login = await api.loginWithGoogle();
    const session = await api.getSession();

    expect(login.user.role).toBe("student");
    expect(session?.mode).toBe("authenticated");
    if (session?.mode === "authenticated") {
      expect(session.isGuest).toBe(false);
      expect(session.user.id).toBe(login.user.id);
    }
  });

  it("opens the seeded admin session for Phase 1 staff testing", async () => {
    const api = new MockApi();
    const login = await api.loginWithTestAdmin();
    const session = await api.getSession();

    expect(login.user.role).toBe("admin");
    expect(session?.mode).toBe("authenticated");
    if (session?.mode === "authenticated") expect(session.user.role).toBe("admin");
    expect((await api.getStudents()).length > 0).toBeTruthy();
  });

  it("denies guests access to booking history, booking writes and admin data", async () => {
    const api = new MockApi();
    await api.createGuestSession();

    await expectFailure(() => api.getMyBookings(), "verified college email");
    await expectFailure(
      () => api.createBooking({ turfId: "turf-1", date: "2099-01-01", slotId: "slot-turf-1-0-0" }),
      "verified college email"
    );
    await expectFailure(() => api.getStudents(), "Admin access required");
    await expectFailure(
      () => api.createTurf({ name: "Guest turf", openDays: [], enabled: true }),
      "Admin access required"
    );
  });

  it("allows guests to read public availability without exposing booking records", async () => {
    const api = new MockApi();
    await api.createGuestSession();

    expect((await api.getBookedSlotIds("turf-1", "2099-01-01")).length).toBe(0);
    expect((await api.getSlotsForTurf("turf-1")).length).toBe(42);
  });
});
