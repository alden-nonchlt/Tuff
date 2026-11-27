import { useCallback, useRef, useState } from "react";
import { View, Text, TouchableOpacity, StatusBar, ActivityIndicator, Alert } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import { useFocusEffect, useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { colors, radius, spacing, typography } from "@/src/theme";

export default function AdminScanner() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("Point the camera at a student's booking QR.");
  const lock = useRef(false);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));

  const onBarcodeScanned = async ({ data }: BarcodeScanningResult) => {
    if (lock.current) return;
    lock.current = true; setWorking(true); setMessage("Checking booking…");
    try {
      const result = await getApi().scanQr(data);
      Alert.alert("Check-in complete", `${result.booking.studentName}\n${result.booking.turfName}\n${result.booking.date} · ${result.booking.slotStart}–${result.booking.slotEnd}`, [{ text: "Scan next", onPress: () => { setMessage("Point the camera at the next booking QR."); lock.current = false; } }]);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "QR check-in failed.");
      lock.current = false;
    } finally { setWorking(false); }
  };

  if (!permission) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} /></View>;
  return <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}><StatusBar barStyle="dark-content" /><View style={{ padding: spacing.page, backgroundColor: colors.surface }}><TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: "700" }}>‹  Dashboard</Text></TouchableOpacity><Text style={{ ...typography.headlineLg, color: colors.onSurface, marginTop: spacing.md }}>QR check-in</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>Scan the student's confirmed booking pass.</Text></View>
    {!permission.granted ? <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: spacing.xl }}><Text style={{ ...typography.bodyMd, color: colors.onSurface, textAlign: "center" }}>Camera access is needed to scan booking QR codes.</Text><TouchableOpacity onPress={() => void requestPermission()} style={{ backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: 14, marginTop: spacing.lg }}><Text style={{ color: colors.onPrimary, fontWeight: "700" }}>Allow camera</Text></TouchableOpacity></View> : <View style={{ flex: 1, padding: spacing.page, justifyContent: "center" }}>
      <View style={{ height: 390, borderRadius: radius.xxl, overflow: "hidden", backgroundColor: "#07170D" }}>{focused && <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={working || lock.current ? undefined : onBarcodeScanned} />}
        <View pointerEvents="none" style={{ position: "absolute", alignSelf: "center", top: 100, width: 220, height: 220, borderWidth: 3, borderColor: "#B9F6CA", borderRadius: 24 }} />
      </View>
      <Text style={{ ...typography.bodyMd, color: colors.onSurface, textAlign: "center", marginTop: spacing.lg }}>{message}</Text>
      {working && <ActivityIndicator style={{ marginTop: spacing.md }} color={colors.primary} />}
      {!!message && message !== "Point the camera at a student's booking QR." && !working && <TouchableOpacity onPress={() => { lock.current = false; setMessage("Point the camera at a student's booking QR."); }} style={{ alignSelf: "center", marginTop: spacing.md, padding: spacing.sm }}><Text style={{ color: colors.primary, fontWeight: "700" }}>Try scanning again</Text></TouchableOpacity>}
    </View>}</View>;
}
