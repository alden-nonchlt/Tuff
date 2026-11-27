/**
 * Booking confirmed — booking ID BK-YYYY-000001 + QR code.
 * Visual: green/white pass design.
 */
import { useEffect, useState } from "react";
import { View, Text, StatusBar, ActivityIndicator, TouchableOpacity } from "react-native";
import { Redirect, useRouter, useLocalSearchParams } from "expo-router";
import QrCode from "react-native-qrcode-svg";
import { getApi } from "@/src/services/api";
import { Booking } from "@/src/types";
import { colors, spacing, typography, radius, shadows } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function BookingConfirmed() {
  const router = useRouter();
  const { state } = useSession();
  const params = useLocalSearchParams();
  const id = params.id as string;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (state.status !== "authenticated" || state.session.user.role !== "student") return;
    let active = true;
    (async () => {
      try {
        const b = await getApi().getBooking(id);
        if (active) setBooking(b);
      } catch (error) {
        if (active) console.error("Could not load confirmed booking", error);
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

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center" }}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!booking) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ paddingHorizontal: spacing.page, paddingTop: 10, paddingBottom: spacing.md }}>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface }}>Booking Confirmed</Text>
        <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: spacing.xs }}>
          Your turf slot is reserved.
        </Text>
      </View>

      {/* QR Pass */}
      <View style={{ marginHorizontal: spacing.page, marginBottom: spacing.lg }}>
        <View
          style={{
            backgroundColor: colors.primary,
            borderRadius: radius.xxl,
            padding: spacing.lg,
            alignItems: "center",
            ...shadows.lg,
          }}
        >
          <View style={{ width: 180, height: 180, backgroundColor: colors.surface, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg }}>
            <QrCode value={booking.id} size={160} color={colors.primary} />
          </View>
          <Text style={{ ...typography.headlineMd, color: colors.onPrimary, fontWeight: "800", letterSpacing: 1 }}>
            {booking.id}
          </Text>
          <Text style={{ ...typography.bodySm, color: colors.surfaceContainer, marginTop: spacing.xs, textAlign: "center" }}>
            Show this QR at the turf gate for check-in.
          </Text>
        </View>
      </View>

      {/* Details */}
      <View style={{ paddingHorizontal: spacing.page, gap: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Turf</Text>
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{booking.turfName}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Date</Text>
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{booking.date}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Time</Text>
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>{booking.slotStart} – {booking.slotEnd}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 }}>
          <Text style={{ ...typography.labelSm, color: colors.onSurfaceMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Status</Text>
          <Text style={{ ...typography.labelMd, color: colors.primary, fontWeight: "700" }}>{booking.status}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.page, marginTop: spacing.lg }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.xl, paddingVertical: 14, alignItems: "center" }}
            onPress={() => router.replace("/(tabs)/bookings")}
          >
            <Text style={{ ...typography.headlineMd, color: colors.primary, fontWeight: "800" }}>View Bookings</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
