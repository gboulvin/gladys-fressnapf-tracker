// Test doubles: a scripted Fressnapf client and an in-memory session store.
import { createHub } from '../src/hub.js';

export const RAW_TRACKER = {
  name: 'Rex',
  battery: 80,
  charging: false,
  position: { lat: 48.85, lng: 2.35, accuracy: 10, timestamp: '2026-01-01T10:00:00Z' },
  led_brightness: { value: 0 },
  deep_sleep: { value: 0 },
  led_activatable: { seen_recently: true },
  tracker_settings: { features: { flash_light: true, sleep_mode: true } },
};

export function fakeClient(overrides = {}) {
  const calls = [];
  const client = {
    calls,
    raw: { ...RAW_TRACKER },
    async requestSmsCode(phone) {
      calls.push(['requestSmsCode', phone]);
      return 42;
    },
    async verifySmsCode(userId, code) {
      calls.push(['verifySmsCode', userId, code]);
      return 'access-token';
    },
    async getDevices() {
      return [{ serial: 'SN1', token: 'tok1' }];
    },
    async getTracker(tracker) {
      const { normalizeTracker } = await import('../src/fressnapf.js');
      return normalizeTracker(tracker.serial, client.raw);
    },
    async setLedBrightness(tracker, value) {
      calls.push(['setLedBrightness', tracker.serial, value]);
    },
    async setDeepSleep(tracker, enabled) {
      calls.push(['setDeepSleep', tracker.serial, enabled]);
    },
    ...overrides,
  };
  return client;
}

export function memoryStore(initial = {}) {
  let session = initial;
  return { load: async () => session, save: async (next) => (session = next), peek: () => session };
}

export async function linkedHub(client = fakeClient()) {
  const store = memoryStore({ userId: 42, accessToken: 'access-token' });
  const hub = createHub({ client, store });
  await hub.init();
  return { hub, client, store };
}
