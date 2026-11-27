/**
 * My Bookings — Upcoming / Past / Cancelled tabs.
 * Visual: green/white cards, status badges.
 */
import { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StatusBar, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { Booking } from "@/src/types";
import { colors, spacing, typography, radius, shadows } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function MyBookings() {
  const router = useRouter();
  const { state } = useSession();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tab, setTab] = useState<"upcoming" | "past" | "cancelled">("upcoming");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (state.status === "loading") return;
    if (state.status !== "authenticated" || state.session.user.role !== "student") {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const b = await getApi().getMyBookings();
        if (active) setBookings(b);
      } catch (error) {
        if (active) console.error("Could not load bookings", error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [state.status]);

  const nowDate = new Date().toISOString().slice(0, 10);

  const filtered = bookings.filter((b) => {
    if (tab === "upcoming") return b.status === "confirmed" || b.status === "checked_in";
    if (tab === "past") return b.status === "completed";
    return b.status === "cancelled" || b.status === "cancelled_by_admin";
  });

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center" }}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (state.status === "guest") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center", padding: spacing.page }}>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface, textAlign: "center" }}>Bookings need an account</Text>
        <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, textAlign: "center", marginTop: spacing.sm }}>Sign in with your verified college email to view your booking history.</Text>
        <TouchableOpacity onPress={() => router.push("/(auth)/login")} style={{ backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: spacing.xl, marginTop: spacing.lg }}>
          <Text style={{ color: colors.onPrimary, fontWeight: "700" }}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.replace("/(tabs)")} style={{ marginTop: spacing.md, padding: spacing.sm }}>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>Continue Browsing</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ paddingHorizontal: spacing.page, paddingTop: 10, paddingBottom: spacing.md }}>
        <Text style={{ ...typography.headlineLg, color: colors.onSurface }}>My Bookings</Text>
        <View style={{ flexDirection: "row", marginTop: spacing.sm, gap: spacing.md }}>
          {["upcoming", "past", "cancelled"].map((t) => (
            <TouchableOpacity
              key={t}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 20,
                backgroundColor: tab === t ? colors.primary : colors.surface,
                borderWidth: 1,
                borderColor: tab === t ? colors.primary : colors.outlineVariant,
              }}
              onPress={() => setTab(t as any)}
            >
              <Text style={{ color: tab === t ? colors.surface : colors.onSurfaceMuted, fontWeight: "700", fontSize: 13 }}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: spacing.lg,
              marginBottom: spacing.sm,
              ...{ shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
              borderWidth: 1,
              borderColor: colors.outlineVariant,
            }}
            onPress={() => router.push({ pathname: "/booking/[id]", params: { id: item.id } })}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <Text style={{ ...typography.titleLg, color: colors.onSurface }}>{item.turfName}</Text>
                <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted }}>{item.date} • {item.slotStart}–{item.slotEnd}</Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: "800", color: colors.primary, backgroundColor: colors.surfaceContainer, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 20 }}>
                {item.status}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: spacing.page, paddingTop: 40, alignItems: "center" }}>
            <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted }}>No {tab} bookings.</Text>
          </View>
        }
      />
    </View>
  );
}
