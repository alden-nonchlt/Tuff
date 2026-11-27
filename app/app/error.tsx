import { View, Text, TouchableOpacity, StatusBar } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { colors, spacing, typography, radius } from "@/src/theme";

const ERRORS: Record<string, { title: string; body: string }> = {
  network: { title: "No network", body: "Check your internet connection and try again." },
  auth: { title: "Not signed in", body: "Please sign in with your college Google account." },
  domain: { title: "Wrong email", body: "Please sign in with your college email." },
  slot_taken: { title: "Slot taken", body: "Someone just booked this slot. Please choose another." },
  already_booked: { title: "Already booked today", body: "You already have a booking today. Cancel it first to pick a different slot." },
  too_late_cancel: { title: "Cancellation closed", body: "Cancellation closed before the slot. Contact the sports office." },
  suspended: { title: "Booking paused", body: "Booking is paused because of repeated no-shows." },
  generic: { title: "Something went wrong", body: "Please try again." },
};

export default function ErrorScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const info = ERRORS[type ?? "generic"] ?? ERRORS.generic;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center", padding: spacing.page }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, width: "100%", alignItems: "center", ...{ shadowColor: colors.primary, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 } }}>
        <Text style={{ ...typography.headlineMd, color: colors.error, marginBottom: spacing.sm }}>{info.title}</Text>
        <Text style={{ ...typography.bodyMd, color: colors.onSurfaceMuted, textAlign: "center", marginBottom: spacing.lg }}>{info.body}</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: spacing.xl }}>
          <Text style={{ color: colors.onPrimary, fontWeight: "700" }}>Go back</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
