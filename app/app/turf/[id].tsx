import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StatusBar, ActivityIndicator, Image, ScrollView } from "react-native";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";
import { getApi } from "@/src/services/api";
import { Turf } from "@/src/types";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function TurfDetails() {
  const router = useRouter();
  const { state } = useSession();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [turf, setTurf] = useState<Turf | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!id) { setLoading(false); setError("Turf not specified."); return; }
    getApi().getTurf(id).then((item) => { if (active) setTurf(item); })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Could not load this turf."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (state.status === "loading") return null;
  if (state.status === "error" || state.status === "unauthenticated" || (state.status === "authenticated" && state.session.user.role === "admin")) return <Redirect href="/(auth)/login" />;
  if (loading) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceTint }}><ActivityIndicator color={colors.primary} size="large" /></View>;
  if (!turf) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, backgroundColor: colors.surfaceTint }}><Text style={{ color: colors.error }}>{error || "This turf could not be found."}</Text><TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16 }}><Text style={{ color: colors.primary, fontWeight: "700" }}>Go back</Text></TouchableOpacity></View>;

  return <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
    <StatusBar barStyle="dark-content" />
    <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.page, paddingTop: 10, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
      <TouchableOpacity onPress={() => router.back()}><Text style={{ ...typography.labelMd, color: colors.primary }}>‹  Back</Text></TouchableOpacity>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 130 }}>
      <View style={{ marginHorizontal: spacing.page, marginTop: spacing.lg, height: 176, borderRadius: radius.xxl, overflow: "hidden", backgroundColor: colors.primary }}>
        {turf.photoUrl ? <Image source={{ uri: turf.photoUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /> : <Image source={turf.id === "turf-1" ? require("../../assets/turf-a.jpg") : turf.id === "turf-2" ? require("../../assets/turf-b.jpg") : require("../../assets/turf-c.jpg")} style={{ width: "100%", height: "100%" }} resizeMode="cover" />}
      </View>
      <View style={{ paddingHorizontal: spacing.page, marginTop: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm }}>
          <Text style={{ ...typography.headlineMd, color: colors.onSurface }}>{turf.name}</Text>
          <Text style={{ ...typography.labelMd, color: turf.enabled ? colors.primary : colors.error }}>{turf.enabled ? "Open" : "Closed"}</Text>
        </View>
        <Text style={{ ...typography.bodyMd, color: colors.onSurfaceMuted, lineHeight: 23 }}>{turf.description || "Campus turf facility."}</Text>
        {!!turf.amenities?.length && <View style={{ marginTop: spacing.xl }}><Text style={{ ...typography.titleMd, color: colors.onSurface, marginBottom: spacing.sm }}>Amenities</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>{turf.amenities.map((a) => <View key={a} style={{ backgroundColor: colors.surfaceContainer, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.full }}><Text style={{ ...typography.labelSm, color: colors.primary }}>{a}</Text></View>)}</View></View>}
      </View>
      <View style={{ marginHorizontal: spacing.page, marginTop: spacing.xl, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.outlineVariant }}>
        <Text style={{ ...typography.titleMd, color: colors.onSurface }}>Good to know</Text>
        <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, lineHeight: 21, marginTop: spacing.sm }}>Bookings are free. Choose one fixed time slot per day. Cancellations close 2 hours before your slot.</Text>
      </View>
    </ScrollView>
    <View style={{ paddingHorizontal: spacing.page, paddingTop: spacing.md, paddingBottom: 28, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.outlineVariant }}>
      <TouchableOpacity style={{ backgroundColor: turf.enabled ? colors.primary : colors.outlineVariant, borderRadius: radius.xl, paddingVertical: 15, alignItems: "center", ...shadows.md }} disabled={!turf.enabled} onPress={() => router.push({ pathname: "/booking/slot-picker", params: { turfId: turf.id } })}>
        <Text style={{ ...typography.headlineMd, color: turf.enabled ? colors.onPrimary : colors.onSurfaceMuted }}>{turf.enabled ? state.status === "guest" ? "View available slots" : "Select a date & slot" : "Turf closed"}</Text>
      </TouchableOpacity>
    </View>
  </View>;
}
