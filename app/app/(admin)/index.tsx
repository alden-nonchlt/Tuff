import { useCallback, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StatusBar, ActivityIndicator, RefreshControl } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { Booking, Turf } from "@/src/types";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function AdminDashboard() {
  const router = useRouter();
  const { state } = useSession();
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setError(""); const [t, b] = await Promise.all([getApi().getTurfs(), getApi().getAllBookings()]); setTurfs(t); setBookings(b); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load dashboard."); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  if (state.status === "loading") return null;
  const active = bookings.filter((b) => b.status === "confirmed" || b.status === "checked_in").length;
  const items = [
    ["Bookings", "Review and manage reservations", "/(admin)/bookings"],
    ["Manage turfs", "Update availability status", "/(admin)/turfs"],
    ["Availability", "Review weekly slots and blocks", "/(admin)/availability"],
    ["Check-in", "Validate a booking QR code", "/(admin)/scanner"],
    ["Settings", "Booking policy and audit history", "/(admin)/settings"],
  ] as const;
  return <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}><StatusBar barStyle="dark-content" /><ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={() => { setLoading(true); void load(); }} />} contentContainerStyle={{ padding: spacing.page, paddingBottom: 32 }}>
    <View style={{ paddingTop: 14, paddingBottom: 20 }}><Text style={{ ...typography.labelMd, color: colors.primaryAccent, letterSpacing: 1 }}>KAHE SPORTS OFFICE</Text><Text style={{ ...typography.headlineLg, color: colors.onSurface, marginTop: 6 }}>Admin dashboard</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>{state.status === "authenticated" ? state.session.user.name : ""}</Text></View>
    {loading && !turfs.length ? <ActivityIndicator color={colors.primary} /> : <View style={{ flexDirection: "row", gap: spacing.sm, marginBottom: spacing.xl }}><StatCard label="Active bookings" value={String(active)} /><StatCard label="Open turfs" value={String(turfs.filter((t) => t.enabled).length)} /></View>}
    {!!error && <Text style={{ color: colors.error, marginBottom: spacing.md }}>{error}</Text>}
    <Text style={{ ...typography.titleLg, color: colors.onSurface, marginBottom: spacing.md }}>Operations</Text>
    {items.map(([title, caption, path]) => <TouchableOpacity key={title} onPress={() => router.push(path)} style={{ backgroundColor: colors.surface, padding: spacing.lg, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.outlineVariant, marginBottom: spacing.sm, flexDirection: "row", alignItems: "center", ...shadows.sm }}><View style={{ flex: 1 }}><Text style={{ ...typography.titleMd, color: colors.onSurface }}>{title}</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>{caption}</Text></View><Text style={{ fontSize: 22, color: colors.primary }}>›</Text></TouchableOpacity>)}
    <TouchableOpacity onPress={async () => { await getApi().logout(); router.replace("/(auth)/login"); }} style={{ padding: spacing.lg, alignItems: "center" }}><Text style={{ ...typography.labelMd, color: colors.error }}>Sign out</Text></TouchableOpacity>
  </ScrollView></View>;
}

function StatCard({ label, value }: { label: string; value: string }) {
  return <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.outlineVariant, ...shadows.sm }}><Text style={{ ...typography.headlineLg, color: colors.primary }}>{value}</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>{label}</Text></View>;
}
