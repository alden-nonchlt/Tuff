/**
 * Booking summary — review details, agree to turf rules, confirm.
 * No payment — booking is FREE.
 * Visual: green/white card, rules checklist, confirm button.
 */
import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StatusBar, ScrollView, ActivityIndicator } from "react-native";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";
import { getApi } from "@/src/services/api";
import { Turf, SlotTemplate } from "@/src/types";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";
import { useSession } from "@/src/auth/session";
import { showGuestBookingPrompt } from "@/src/auth/guestPrompt";

export default function Summary() {
  const router = useRouter();
  const { state } = useSession();
  const params = useLocalSearchParams();
  const turfId = params.turfId as string;
  const date = params.date as string;
  const slotId = params.slotId as string;
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [turf, setTurf] = useState<Turf | null>(null);
  const [slot, setSlot] = useState<SlotTemplate | null>(null);

  useEffect(() => {
    if (!turfId || !slotId) return;
    let active = true;
    Promise.all([getApi().getTurf(turfId), getApi().getSlotsForTurf(turfId)])
      .then(([loadedTurf, slots]) => {
        if (!active) return;
        setTurf(loadedTurf);
        setSlot(slots.find((item) => item.id === slotId) ?? null);
      })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Could not load booking summary."); });
    return () => { active = false; };
  }, [turfId, slotId]);

  useEffect(() => {
    if (state.status === "guest") {
      showGuestBookingPrompt(
        () => router.push("/(auth)/login"),
        () => router.back()
      );
    }
  }, [router, state.status]);

  const confirmBooking = async () => {
    if (state.status === "guest") {
      showGuestBookingPrompt(
        () => router.push("/(auth)/login"),
        () => router.back()
      );
      return;
    }
    if (!agreed) {
      setError("Please agree to the turf rules and cancellation policy.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await getApi().createBooking({ turfId, date, slotId });
      router.replace(`/booking/confirmed/${result.booking.id}`);
    } catch (e: any) {
      setError(e.message || "Booking failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  if (state.status === "loading" || state.status === "guest") return null;
  if (state.status === "unauthenticated" || state.status === "error") {
    return <Redirect href="/(auth)/login" />;
  }
  if (state.session.user.role !== "student") return <Redirect href="/(auth)/login" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ paddingHorizontal: spacing.page, paddingTop: 10 }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>← Back</Text>
        </TouchableOpacity>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface, marginTop: spacing.sm }}>Booking Summary</Text>
      </View>

      {(!turf || !slot) ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          {error ? <Text style={{ color: colors.error }}>{error}</Text> : <ActivityIndicator color={colors.primary} />}
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: spacing.lg }}>
          <ScrollViewContent turf={turf} date={date} slot={slot} />
        </ScrollView>
      )}

      <View style={{ paddingHorizontal: spacing.page, marginTop: spacing.lg }}>
        <TouchableOpacity
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            marginBottom: spacing.lg,
            backgroundColor: colors.surface,
            padding: 12,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: agreed ? colors.primary : colors.outlineVariant,
          }}
          onPress={() => setAgreed(!agreed)}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: radius.sm,
              backgroundColor: agreed ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: agreed ? colors.primary : colors.outlineVariant,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {agreed && <Text style={{ color: colors.onPrimary, fontSize: 14, fontWeight: "800" }}>✓</Text>}
          </View>
          <Text style={{ ...typography.bodySm, color: colors.onSurface }}>
            I agree to the turf rules and cancellation policy. Booking is personal — no sharing slots.
          </Text>
        </TouchableOpacity>

        {error && (
          <View style={{ marginBottom: spacing.sm }}>
            <Text style={{ ...typography.fine, color: colors.error }}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={{
            backgroundColor: agreed ? colors.primary : colors.outlineVariant,
            borderRadius: radius.xl,
            paddingVertical: 16,
            alignItems: "center",
            marginBottom: spacing.lg,
            ...shadows.md,
            opacity: agreed ? 1 : 0.6,
          }}
          disabled={!agreed}
          onPress={confirmBooking}
        >
          <Text style={{ ...typography.headlineMd, color: agreed ? colors.onPrimary : colors.onSurfaceMuted }}>
          {loading ? "Confirming..." : "Confirm free booking"}
          </Text>
        </TouchableOpacity>

        <Text style={{ ...typography.fine, color: colors.onSurfaceMuted, textAlign: "center" }}>
          Booking is FREE. No payment required. You will receive a QR pass after confirmation.
        </Text>
      </View>
    </View>
  );
}

function ScrollViewContent({ turf, date, slot }: { turf: Turf; date: string; slot: SlotTemplate }) {
  return (
    <View style={{ paddingHorizontal: spacing.page, paddingBottom: spacing.lg }}>
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, ...shadows.sm, borderWidth: 1, borderColor: colors.outlineVariant }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Turf</Text>
          <Text style={{ ...typography.labelMd, color: colors.primary, fontWeight: "700" }}>{turf.name}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Date</Text>
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{date}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Time</Text>
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{slot.startTime} – {slot.endTime}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Cost</Text>
          <Text style={{ ...typography.headlineMd, color: colors.primary, fontWeight: "800" }}>₹0 — FREE</Text>
        </View>
      </View>

      <View style={{ marginBottom: spacing.lg }}>
        <Text style={{ ...typography.labelMd, color: colors.onSurface, marginBottom: spacing.sm, textTransform: "uppercase", letterSpacing: 0.5 }}>Turf Rules</Text>
        <View style={{ gap: spacing.sm }}>
          {["Turf-appropriate footwear only.", "No food, glass bottles or smoking/vaping. Water allowed.", "Be on time and leave on time. Vacate at slot end.", "Booking is personal — no sharing slots."].map((r, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
              <Text style={{ color: colors.primaryAccent, fontWeight: "700", marginTop: 1 }}>•</Text>
              <Text style={{ ...typography.bodySm, color: colors.onSurface }}>{r}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
