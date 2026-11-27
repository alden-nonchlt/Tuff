import { Redirect, Tabs } from "expo-router";
import { colors } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function TabsLayout() {
  const { state } = useSession();
  if (state.status === "loading") return null;
  if (state.status === "error" || state.status === "unauthenticated") {
    return <Redirect href="/(auth)/login" />;
  }
  if (state.status === "authenticated" && state.session.user.role === "admin") {
    return <Redirect href="/(admin)" />;
  }
  const isGuest = state.status === "guest";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceMuted,
        tabBarStyle: { height: 64, paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.outlineVariant, backgroundColor: colors.surface },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings", href: isGuest ? null : undefined }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      <Tabs.Screen name="notifications" options={{ title: "Notifications", href: isGuest ? null : undefined }} />
    </Tabs>
  );
}
