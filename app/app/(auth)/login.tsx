import { useRef, useState } from "react";
import { View, Text, TouchableOpacity, StatusBar, Image, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";
import { getApi } from "@/src/services/api";
import { useSession } from "@/src/auth/session";

export default function Login() {
  const router = useRouter(); const { refreshSession } = useSession(); const actionInProgress = useRef(false);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const login = async (mode: "guest" | "student" | "admin") => {
    if (actionInProgress.current) return;
    actionInProgress.current = true; setError(""); setLoading(true);
    try {
      const result = mode === "guest" ? null : mode === "admin" ? await getApi().loginWithTestAdmin() : await getApi().loginWithGoogle();
      if (mode === "guest") await getApi().createGuestSession();
      await refreshSession();
      router.replace(mode === "guest" ? "/(tabs)" : result?.user.role === "admin" ? "/(admin)" : "/(tabs)");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign in. Please try again."); }
    finally { actionInProgress.current = false; setLoading(false); }
  };
  return <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}><StatusBar barStyle="dark-content" /><ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.page, paddingVertical: 36 }} keyboardShouldPersistTaps="handled">
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.xxl, padding: spacing.xl, borderWidth: 1, borderColor: colors.outlineVariant, ...shadows.sm }}>
      <View style={{ alignItems: "center", marginBottom: spacing.xl }}><Image source={require("../../assets/kahe-logo.png")} style={{ width: 92, height: 92 }} resizeMode="contain" /><Text style={{ ...typography.headlineLg, color: colors.onSurface, marginTop: spacing.md }}>KAHE Turf</Text><Text style={{ ...typography.bodyMd, color: colors.onSurfaceMuted, marginTop: spacing.sm, textAlign: "center" }}>Book a campus turf in a few easy steps.</Text></View>
      <View style={{ backgroundColor: colors.surfaceTint, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md }}><Text style={{ ...typography.labelMd, color: colors.primary }}>COLLEGE COMMUNITY</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>Sign in with your college account to confirm bookings.</Text></View>
      <TouchableOpacity style={{ backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 16, alignItems: "center", ...shadows.sm }} disabled={loading} onPress={() => void login("student")}><Text style={{ color: colors.onPrimary, fontWeight: "700", fontSize: 15 }}>{loading ? "Signing in…" : "Sign in with Google"}</Text></TouchableOpacity>
      <TouchableOpacity style={{ backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.outlineVariant, borderRadius: radius.lg, paddingVertical: 15, alignItems: "center", marginTop: spacing.md }} disabled={loading} onPress={() => void login("guest")}><Text style={{ color: colors.primary, fontWeight: "700", fontSize: 15 }}>{loading ? "Please wait…" : "Continue as Guest"}</Text></TouchableOpacity>
      <TouchableOpacity disabled={loading} onPress={() => void login("admin")} style={{ padding: spacing.md, marginTop: spacing.sm, alignItems: "center" }}><Text style={{ color: colors.onSurfaceMuted, fontSize: 12, fontWeight: "600" }}>Staff test access · Phase 1</Text></TouchableOpacity>
      {loading && <ActivityIndicator style={{ marginTop: spacing.md }} color={colors.primary} />}
      {!!error && <Text style={{ ...typography.fine, color: colors.error, textAlign: "center", marginTop: spacing.md }}>{error}</Text>}
      <View style={{ marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.outlineVariant }}><Text style={{ ...typography.fine, color: colors.onSurfaceMuted, textAlign: "center", lineHeight: 18 }}>Guests can browse turf availability. Bookings are free and require a college account.</Text></View>
    </View>
  </ScrollView></View>;
}
