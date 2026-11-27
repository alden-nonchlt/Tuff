/**
 * Profile screen — user info, settings links, logout.
 * Visual: green/white, account card.
 */
import { View, Text, TouchableOpacity, StatusBar, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { useSession } from "@/src/auth/session";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";

export default function Profile() {
  const router = useRouter();
  const { state, refreshSession } = useSession();
  const user = state.status === "authenticated" ? state.session.user : null;
  const isGuest = state.status === "guest";

  if (state.status === "loading") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center" }}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!user && !isGuest) return null;

  const handleLogout = async () => {
    Alert.alert(isGuest ? "Exit Guest Mode" : "Sign Out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: isGuest ? "Exit" : "Sign Out", style: "destructive", onPress: async () => {
        try {
          await getApi().logout();
          await refreshSession();
          router.replace("/(auth)/login");
        } catch (error) {
          Alert.alert("Could not sign out", error instanceof Error ? error.message : "Please try again.");
        }
      }},
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ paddingHorizontal: spacing.page, paddingTop: 10, paddingBottom: spacing.md }}>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface }}>Profile</Text>
      </View>

      <View style={{ paddingHorizontal: spacing.page, marginBottom: spacing.lg }}>
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.xxl,
            padding: spacing.lg,
            alignItems: "center",
            ...shadows.sm,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
          }}
        >
          <View style={{ width: 72, height: 72, borderRadius: radius.full, backgroundColor: colors.surfaceContainer, alignItems: "center", justifyContent: "center", marginBottom: spacing.md }}>
            <Text style={{ color: colors.primary, fontSize: 30, fontWeight: "800" }}>{user?.name.charAt(0) ?? "G"}</Text>
          </View>
          <Text style={{ ...typography.headlineMd, color: colors.onSurface }}>{user?.name ?? "Guest"}</Text>
          <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted }}>{user?.email ?? "Browsing without an account"}</Text>
          <View style={{ marginTop: spacing.sm }}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: colors.primary, backgroundColor: colors.surfaceContainer, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full }}>
              {isGuest ? "Guest" : user?.role === "admin" ? "Admin" : "Student"}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.page, gap: spacing.sm }}>
        {isGuest && <TouchableOpacity
          style={{
            backgroundColor: colors.primary,
            borderRadius: radius.lg,
            paddingVertical: 14,
            paddingHorizontal: spacing.page,
            alignItems: "center",
            ...shadows.sm,
          }}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={{ ...typography.bodyMd, color: colors.onPrimary, fontWeight: "700" }}>Sign In to Book</Text>
        </TouchableOpacity>}

        <TouchableOpacity
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            paddingVertical: 14,
            paddingHorizontal: spacing.page,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            ...shadows.sm,
          }}
        >
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>Privacy Policy & Terms</Text>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            paddingVertical: 14,
            paddingHorizontal: spacing.page,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            ...shadows.sm,
          }}
        >
          <Text style={{ ...typography.bodyMd, color: colors.onSurface }}>Help & Turf Rules</Text>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            paddingVertical: 14,
            paddingHorizontal: spacing.page,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            ...shadows.sm,
          }}
          onPress={handleLogout}
        >
          <Text style={{ ...typography.bodyMd, color: colors.error }}>{isGuest ? "Exit Guest Mode" : "Sign Out"}</Text>
          <Text style={{ ...typography.labelMd, color: colors.error }}>→</Text>
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: spacing.page, marginTop: spacing.lg }}>
        <Text style={{ ...typography.fine, color: colors.onSurfaceMuted, textAlign: "center" }}>
          Karpagam Campus Turf — Booking is FREE. No payments.
        </Text>
      </View>
    </View>
  );
}
