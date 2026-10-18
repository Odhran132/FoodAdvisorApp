import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';

const DEVICE_ID_KEY = 'foodadvisor.device_id';

let cached: string | null = null;

/**
 * Interim identity for Phase 3 — a random UUID persisted on-device via
 * AsyncStorage. Not tied to a real account; replaced by Supabase Auth's
 * user id in Phase 4.
 */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;

  const stored = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (stored) {
    cached = stored;
    return stored;
  }

  const id = randomUUID();
  await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  cached = id;
  return id;
}
