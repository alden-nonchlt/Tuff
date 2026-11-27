/**
 * Test runner for business rules.
 * Run: npx tsc --noEmit && node dist/run-tests.js
 */
import { runTests } from "./src/test-helpers";
import "./src/rules.test"; // registers all describe/it tests

// Mock the AsyncStorage native module so MockApi session tests can run in Node.
const asyncStorage = require("@react-native-async-storage/async-storage").default as {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  clear: () => Promise<void>;
};
const localStore = new Map<string, string>();
asyncStorage.getItem = async (key) => localStore.get(key) ?? null;
asyncStorage.setItem = async (key, value) => { localStore.set(key, value); };
asyncStorage.removeItem = async (key) => { localStore.delete(key); };
asyncStorage.clear = async () => { localStore.clear(); };

require("./src/mockApi.test"); // registers local auth/session tests after storage is mocked

void runTests();
