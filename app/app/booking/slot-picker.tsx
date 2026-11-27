/**
 * Date + Slot picker — choose date and fixed slot.
 * States: available / booked / blocked / past.
 * No duration picker — fixed slots only.
 * Business rules enforced in rules.ts via MockApi.
 */
import { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StatusBar, ActivityIndicator } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { getApi } from "@/src/services/api";
import { getTodayKolkata, isPastSlot } from "@/src/rules";
import { addDaysKolkata } from "@/src/utils/date";
import { SlotTemplate, BlockedSlot } from "@/src/types";
import { colors, spacing, typography, shadows, radius } from "@/src/theme";
import { useSession } from "@/src/auth/session";
import { showGuestBookingPrompt } from "@/src/auth/guestPrompt";

export default function SlotPicker() {
  const router = useRouter();
  const { turfId } = useLocalSearchParams<{ turfId?: string }>();
  const { state } = useSession();
  const [selectedDate, setSelectedDate] = useState<string>(getTodayKolkata());
  const [slots, setSlots] = useState<SlotTemplate[]>([]);
  const [bookedSlotIds, setBookedSlotIds] = useState<string[]>([]);
  const [blocks, setBlocks] = useState<BlockedSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<SlotTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const generateDates = () => {
    const dates: string[] = [];
    let d = getTodayKolkata();
    for (let i = 0; i < 7; i++) {
      dates.push(d);
      d = addDaysKolkata(d, 1);
    }
    return dates;
  };

  const dates = generateDates();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedSlot(null);
    setError("");
    if (!turfId) {
      setError("Choose a turf before viewing its slots.");
      setLoading(false);
      return () => { active = false; };
    }
    (async () => {
      try {
        const turf = await getApi().getTurf(turfId);
        if (!turf) throw new Error("Turf not found.");
        const weekday = new Date(selectedDate + "T00:00:00+05:30").getUTCDay();
        const [allSlots, blockedSlots, booked] = await Promise.all([
          getApi().getSlotsForTurf(turfId),
          getApi().getBlockedSlots(),
          getApi().getBookedSlotIds(turfId, selectedDate),
        ]);
        if (!active) return;
        setSlots(allSlots.filter((slot) => slot.weekday === weekday && slot.enabled));
        setBlocks(blockedSlots);
        setBookedSlotIds(booked);
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : "Could not load slots.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [turfId, selectedDate]);

  const onSelectSlot = (slot: SlotTemplate) => {
    if (!turfId) return;
    if (slotStatus(slot) !== "available") return;
    setSelectedSlot(slot);
    setError("");
  };

  const slotStatus = (slot: SlotTemplate): "available" | "booked" | "blocked" | "past" => {
    if (bookedSlotIds.includes(slot.id)) return "booked";
    const blocked = blocks.find((bl) => bl.turfId === turfId && bl.date === selectedDate && (!bl.slotId || bl.slotId === slot.id));
    if (blocked) return "blocked";
    if (isPastSlot(selectedDate, slot)) return "past";
    return "available";
  };

  if (state.status === "loading") return null;
  if (state.status === "error" || state.status === "unauthenticated" ||
      (state.status === "authenticated" && state.session.user.role === "admin")) {
    return <Redirect href="/(auth)/login" />;
  }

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
      <View style={{ paddingHorizontal: spacing.page, paddingTop: 10, paddingBottom: spacing.md }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ ...typography.labelMd, color: colors.primary }}>← Back</Text>
        </TouchableOpacity>
        <Text style={{ ...typography.headlineMd, color: colors.onSurface, marginTop: spacing.sm }}>Pick Date & Slot</Text>
        <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: spacing.xs }}>
          Choose a date and one of the fixed PM slots.
        </Text>
      </View>

      {/* Date scroll */}
      <View style={{ paddingHorizontal: spacing.page, marginBottom: spacing.lg }}>
        <FlatList
          data={dates}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item}
          renderItem={({ item }) => {
            const isSelected = item === selectedDate;
            const d = new Date(item + "T00:00:00+05:30");
            const day = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
            const num = d.getDate();
            return (
              <TouchableOpacity
                key={item}
                style={{
                  width: 70,
                  alignItems: "center",
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderRadius: radius.lg,
                  paddingVertical: 10,
                  marginRight: spacing.sm,
                  ...(isSelected ? shadows.md : shadows.sm),
                  borderWidth: 1,
                  borderColor: colors.outlineVariant,
                }}
                onPress={() => setSelectedDate(item)}
              >
                <Text style={{ color: isSelected ? colors.onPrimary : colors.onSurfaceMuted, fontSize: 11, fontWeight: "700", textTransform: "uppercase" }}>
                  {day}
                </Text>
                <Text style={{ color: isSelected ? colors.onPrimary : colors.onSurface, fontSize: 18, fontWeight: "800", marginTop: 2 }}>
                  {num}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Slots grid */}
      <View style={{ paddingHorizontal: spacing.page }}>
        {turfId ? (
          <>
            <Text style={{ ...typography.labelMd, color: colors.onSurface, marginBottom: spacing.sm, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Slots (PM)
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {slots.map((slot) => {
                const status = slotStatus(slot);
                const isSelected = selectedSlot?.id === slot.id;
                const bg = status === "available" ? (isSelected ? colors.primary : colors.surface) : colors.outlineVariant;
                const txt = status === "available" ? (isSelected ? colors.onPrimary : colors.onSurface) : colors.onSurfaceMuted;
                const border = status === "available" ? (isSelected ? colors.primary : colors.outlineVariant) : colors.outlineVariant;
                return (
                  <TouchableOpacity
                    key={slot.id}
                    style={{
                      width: "48%",
                      backgroundColor: bg,
                      borderWidth: 1,
                      borderColor: border,
                      borderRadius: radius.lg,
                      paddingVertical: 14,
                      alignItems: "center",
                      ...(status === "available" && isSelected && shadows.md),
                      opacity: status === "booked" || status === "past" ? 0.5 : 1,
                    }}
                    disabled={status !== "available"}
                    onPress={() => onSelectSlot(slot)}
                  >
                    <Text style={{ color: txt, fontSize: 13, fontWeight: "700" }}>
                      {slot.startTime} – {slot.endTime}
                    </Text>
                    {status === "booked" && (
                      <Text style={{ fontSize: 10, color: colors.error, marginTop: 2, fontWeight: "700" }}>
                        Booked
                      </Text>
                    )}
                    {status === "blocked" && (
                      <Text style={{ fontSize: 10, color: colors.warn, marginTop: 2, fontWeight: "700" }}>
                        Blocked
                      </Text>
                    )}
                    {status === "past" && (
                      <Text style={{ fontSize: 10, color: colors.onSurfaceMuted, marginTop: 2, fontWeight: "700" }}>
                        Past
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            {slots.length === 0 && (
              <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted, marginTop: spacing.lg }}>
                No slots available for this day.
              </Text>
            )}
          </>
        ) : (
          <View style={{ marginTop: spacing.lg, alignItems: "center" }}>
            <Text style={{ ...typography.bodySm, color: colors.onSurfaceMuted }}>Select a turf to see slots.</Text>
          </View>
        )}
      </View>

      {error && (
        <View style={{ marginHorizontal: spacing.page, marginTop: spacing.sm }}>
          <Text style={{ ...typography.fine, color: colors.error }}>{error}</Text>
        </View>
      )}

      <View style={{ paddingHorizontal: spacing.page, paddingBottom: 100 }}>
        {selectedSlot && turfId && (
          <TouchableOpacity
            style={{
              backgroundColor: colors.primary,
              borderRadius: radius.xl,
              paddingVertical: 15,
              alignItems: "center",
              marginTop: spacing.lg,
              ...shadows.md,
            }}
            onPress={() => {
              if (state.status === "guest") {
                showGuestBookingPrompt(
                  () => router.push("/(auth)/login"),
                  () => router.back()
                );
                return;
              }
              router.push({
                pathname: "/booking/summary",
                params: { turfId, date: selectedDate, slotId: selectedSlot.id },
              });
            }}
          >
            <Text style={{ ...typography.headlineMd, color: colors.onPrimary }}>Continue to Summary</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
