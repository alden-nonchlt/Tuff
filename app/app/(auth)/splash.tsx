import { useEffect } from "react";
import { View, Text, StatusBar, Image } from "react-native";
import { useRouter } from "expo-router";
import { colors, spacing, typography, radius } from "@/src/theme";
import { useSession } from "@/src/auth/session";

export default function Splash() {
  const router = useRouter(); const { state } = useSession();
  useEffect(() => {
    if (state.status === "loading") return;
    if (state.status === "guest") router.replace("/(tabs)");
    else if (state.status === "authenticated") router.replace(state.session.user.role === "admin" ? "/(admin)" : "/(tabs)");
    else router.replace("/(auth)/login");
  }, [router, state.status]);
  return <View style={{ flex: 1, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}><StatusBar barStyle="light-content" /><Image source={require("../../assets/kahe-logo.png")} style={{ width: 112, height: 112, borderRadius: radius.xl, backgroundColor: colors.surface, marginBottom: spacing.lg }} resizeMode="contain" /><Text style={{ ...typography.headlineMd, color: colors.surface, letterSpacing: 2, textTransform: "uppercase" }}>Karpagam Turf</Text><Text style={{ ...typography.labelSm, color: colors.surfaceContainer, marginTop: spacing.xs, letterSpacing: 1 }}>Book. Play. Enjoy.</Text></View>;
}
