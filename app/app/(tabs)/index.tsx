/**
 * Home screen — 3 campus turfs.
 * Visual: green/white cards, spot clean layout.
 */
import { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StatusBar, ActivityIndicator, Image, ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { Turf } from "@/src/types";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";

export default function Home() {
  const router = useRouter();
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const t = await getApi().getTurfs();
        setTurfs(t);
      } catch (error) {
        console.error("Could not load turfs", error);
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center" }}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}>
      <StatusBar barStyle="dark-content" />
      <FlatList
        data={turfs}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View>
            <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.page, paddingTop: 18, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                    <Image source={require("../../assets/kahe-logo.png")} style={{ width: 38, height: 38 }} resizeMode="contain" />
                    <View><Text style={{ ...typography.labelMd, color: colors.primaryAccent, letterSpacing: 1 }}>KARPAGAM CAMPUS</Text><Text style={{ ...typography.titleMd, color: colors.onSurface, marginTop: 2 }}>Turf Booking</Text></View>
                  </View>
                </View>
                <TouchableOpacity onPress={() => router.push("/(tabs)/notifications")} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 20, color: colors.primary }}>♧</Text>
                </TouchableOpacity>
              </View>
            </View>
            <ImageBackground source={require("../../assets/turf-a.jpg")} resizeMode="cover" imageStyle={{ borderRadius: radius.xxl }} style={{ margin: spacing.page, padding: spacing.xl, minHeight: 202, justifyContent: "center", borderRadius: radius.xxl, overflow: "hidden", backgroundColor: colors.primary }}>
              <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(10,59,31,0.76)" }} />
              <Text style={{ color: "#B9F6CA", fontSize: 12, fontWeight: "700", letterSpacing: 1 }}>PLAY ON CAMPUS</Text>
              <Text style={{ color: "#FFFFFF", fontSize: 27, fontWeight: "800", marginTop: 10 }}>Your game starts here.</Text>
              <Text style={{ color: "#E8F5E9", fontSize: 14, marginTop: 8, lineHeight: 21 }}>Choose a campus turf and find a time that works.</Text>
              <View style={{ alignSelf: "flex-start", marginTop: 18, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.16)", paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ color: "white", fontSize: 12, fontWeight: "700" }}>FREE STUDENT BOOKINGS</Text></View>
            </ImageBackground>
            <View style={{ paddingHorizontal: spacing.page, marginBottom: spacing.md }}>
              <Text style={{ ...typography.headlineMd, color: colors.onSurface }}>Choose your turf</Text>
              <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>Three campus grounds, one easy booking.</Text>
            </View>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 105 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={turfCard()}
            onPress={() => router.push({ pathname: "/turf/[id]", params: { id: item.id } })}
          >
            <Image source={item.id === "turf-1" ? require("../../assets/turf-a.jpg") : item.id === "turf-2" ? require("../../assets/turf-b.jpg") : require("../../assets/turf-c.jpg")} style={{ width: 76, height: 76, borderRadius: radius.lg, marginRight: spacing.md }} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ ...typography.titleLg, color: colors.onSurface }}>{item.name}</Text>
                <Text style={{ color: colors.primary, fontSize: 20, fontWeight: "700" }}>›</Text>
              </View>
              <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }} numberOfLines={2}>{item.description || "Campus football turf"}</Text>
              <View style={{ marginTop: spacing.sm, flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: item.enabled ? colors.primaryBright : colors.error }} />
                <Text style={{ fontSize: 12, fontWeight: "700", color: item.enabled ? colors.primary : colors.error }}>{item.enabled ? "Available to book" : "Temporarily closed"}</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => (
          <View style={{ height: spacing.sm, width: "100%" }} />
        )}
      />
    </View>
  );
}

function turfCard() {
  return {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginHorizontal: spacing.page,
    minHeight: 100,
    flexDirection: "row" as const,
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  };
}
