import { useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StatusBar, ActivityIndicator } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { AuditLog, SettingsEntry } from "@/src/types";
import { colors, radius, spacing, typography } from "@/src/theme";

export default function AdminSettings() {
  const router = useRouter(); const [settings, setSettings] = useState<SettingsEntry[]>([]); const [logs, setLogs] = useState<AuditLog[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = useCallback(async () => { try { setError(""); const [s, a] = await Promise.all([getApi().getSettings(), getApi().getAuditLog(20)]); setSettings(s); setLogs(a); } catch (e) { setError(e instanceof Error ? e.message : "Could not load admin data."); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <View style={{ flex: 1, backgroundColor: colors.surfaceTint }}><StatusBar barStyle="dark-content" /><View style={{ padding: spacing.page, backgroundColor: colors.surface }}><TouchableOpacity onPress={() => router.back()}><Text style={{ color: colors.primary, fontWeight: "700" }}>‹  Dashboard</Text></TouchableOpacity><Text style={{ ...typography.headlineLg, color: colors.onSurface, marginTop: spacing.md }}>Settings & audit</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>Current booking rules and recent admin actions.</Text></View>
    {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : <FlatList data={[{ type: "section", key: "rules" }, ...settings.map((item, i) => ({ type: "setting", key: `s-${i}`, item })), { type: "section", key: "audit" }, ...logs.map((item, i) => ({ type: "audit", key: `a-${i}`, item }))] as ({type:string; key:string; item?: SettingsEntry | AuditLog})[]} keyExtractor={(x) => x.key} contentContainerStyle={{ padding: spacing.page, paddingBottom: 32 }} ListEmptyComponent={<Text style={{ color: colors.error }}>{error}</Text>} renderItem={({ item }) => {
      if (item.type === "section") return <Text style={{ ...typography.titleLg, color: colors.onSurface, marginTop: spacing.lg, marginBottom: spacing.sm }}>{item.key === "rules" ? "Booking rules" : "Recent activity"}</Text>;
      if (item.type === "setting") { const entry = item.item as SettingsEntry; return <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.xs, flexDirection: "row", justifyContent: "space-between" }}><Text style={{ ...typography.bodySm, color: colors.onSurface }}>{entry.key.replaceAll(/([A-Z])/g, " $1")}</Text><Text style={{ ...typography.labelMd, color: colors.primary }}>{String(entry.value)}</Text></View>; }
      const log = item.item as AuditLog; return <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.xs }}><Text style={{ ...typography.labelMd, color: colors.onSurface }}>{log.action.replaceAll("_", " ")}</Text><Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: 4 }}>{log.adminName} · {log.entityType} {log.entityId}</Text><Text style={{ ...typography.fine, color: colors.onSurfaceMuted, marginTop: 4 }}>{log.reason || log.newValue || new Date(log.createdAt).toLocaleString()}</Text></View>;
    }} />}</View>;
}
