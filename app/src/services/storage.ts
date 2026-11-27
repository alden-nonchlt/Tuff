/**
 * Device-local storage used ONLY by MockApi (Phase 1).
 * Screens never touch this directly — they go through src/services/api.ts.
 * Phase 2: this file is replaced by the HTTP client; screens are unchanged.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "kahe_turf_v1";

export const storage = {
  async get<T>(key: string): Promise<T | null> {
    const raw = await AsyncStorage.getItem(`${PREFIX}:${key}`);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  },
  async set<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(`${PREFIX}:${key}`, JSON.stringify(value));
  },
  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(`${PREFIX}:${key}`);
  },
  async clear(): Promise<void> {
    await AsyncStorage.clear();
  },
};