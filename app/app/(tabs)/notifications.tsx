/**
 * Notifications screen — in-app notification list.
 * Visual: green/white, unread dots.
 */
import { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StatusBar, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { Notification } from "@/src/types";
import { colors, spacing, typography, radius, shadows } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function Notifications() {
  const router = useRouter();
  const { state } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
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
        const n = await getApi().getNotifications();
        if (active) setNotifications(n);
      } catch (error) {
        if (active) console.error("Could not load notifications", error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [state.status]);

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
        <Text style={{ ...typography.headlineMd, color: colors.onSurface, textAlign: "center" }}>Notifications need an account</Text>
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
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>← Back</Text>
        </TouchableOpacity>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface, marginTop: spacing.sm }}>Notifications</Text>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.xl,
              padding: spacing.lg,
              marginBottom: spacing.sm,
              ...shadows.sm,
              borderWidth: 1,
              borderColor: colors.outlineVariant,
            }}
            onPress={() => {
              getApi().markNotificationRead(item.id);
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", gap: spacing.sm, marginBottom: spacing.xs }}>
                  <Text style={{ ...typography.labelSm, color: item.read ? colors.onSurfaceMuted : colors.primary }}>
                    {item.title}
                  </Text>
                  {!item.read && (
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
                  )}
                </View>
                <Text style={{ ...typography.bodySm, color: colors.onSurface }}>{item.body}</Text>
              </View>
              <Text style={{ ...typography.fine, color: colors.onSurfaceMuted }}>{new Date(item.createdAt).toLocaleDateString()}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: spacing.page, paddingTop: 40, alignItems: "center" }}>
            <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted }}>No notifications yet.</Text>
          </View>
        }
      />
    </View>
  );
}
