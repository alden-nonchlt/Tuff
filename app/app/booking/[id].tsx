/**
 * Booking details — view booking + Cancel option (enforces cancellation cutoff).
 * Visual: green/white card, cancel button if within cutoff.
 */
import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StatusBar, ActivityIndicator, Alert } from "react-native";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";
import { getApi } from "@/src/services/api";
import { canCancel } from "@/src/rules";
import { Booking } from "@/src/types";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function BookingDetails() {
  const router = useRouter();
  const { state } = useSession();
  const params = useLocalSearchParams();
  const id = params.id as string;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (state.status !== "authenticated" || state.session.user.role !== "student") return;
    let active = true;
    (async () => {
      try {
        const b = await getApi().getBooking(id);
        if (active) setBooking(b);
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : "Could not load booking.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id, state.status]);

  if (state.status === "guest" || state.status === "unauthenticated" || state.status === "error" ||
      (state.status === "authenticated" && state.session.user.role !== "student")) {
    return <Redirect href="/(tabs)" />;
  }

  const handleCancel = async () => {
    if (!booking) return;
    const allowed = canCancel(booking, {});
    if (!allowed.allowed) {
      setError(allowed.reason ?? "");
      return;
    }
    Alert.alert(
      "Cancel Booking?",
      "This will free your slot for today. You can book again later.",
      [
        { text: "Keep", style: "cancel" },
        { text: "Cancel Booking", style: "destructive", onPress: async () => {
          setLoading(true);
          try {
            await getApi().cancelBooking(id);
            router.replace("/(tabs)/bookings");
          } catch (e: any) {
            setError(e.message || "Cancellation failed.");
          } finally {
            setLoading(false);
          }
        }},
      ]
    );
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center" }}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!booking) return null;

  const canCancelNow = canCancel(booking, {}).allowed;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ paddingHorizontal: spacing.page, paddingTop: 10, paddingBottom: spacing.md }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>← Back</Text>
        </TouchableOpacity>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface, marginTop: spacing.sm }}>{booking.id}</Text>
      </View>

      <View style={{ paddingHorizontal: spacing.page, gap: spacing.lg }}>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, ...shadows.sm, borderWidth: 1, borderColor: colors.outlineVariant }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
            <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Turf</Text>
            <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{booking.turfName}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
            <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Date</Text>
            <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{booking.date}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
            <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Time</Text>
            <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{booking.slotStart} – {booking.slotEnd}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 }}>
            <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Status</Text>
            <Text style={{ ...typography.labelMd, color: booking.status === "confirmed" ? colors.primary : colors.onSurfaceMuted, fontWeight: "700" }}>{booking.status}</Text>
          </View>
        </View>

        {canCancelNow ? (
          <TouchableOpacity
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: colors.error,
              borderRadius: radius.xl,
              paddingVertical: 15,
              alignItems: "center",
              ...{ shadowColor: colors.error, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
            }}
            onPress={handleCancel}
          >
            <Text style={{ ...typography.headlineMd, color: colors.error, fontWeight: "800" }}>Cancel Booking</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: radius.xl, padding: 14, alignItems: "center" }}>
            <Text style={{ ...typography.labelSm, color: colors.error, textAlign: "center" }}>
              Cancellation closed — contact the sports office.
            </Text>
          </View>
        )}

        {error && (
          <View style={{ marginTop: spacing.sm }}>
            <Text style={{ ...typography.fine, color: colors.error }}>{error}</Text>
          </View>
        )}
      </View>
    </View>
  );
}
