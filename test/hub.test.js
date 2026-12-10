import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createHub } from '../src/hub.js';
import { FEATURE } from '../src/devices/tracker.js';
import { RAW_TRACKER, fakeClient, linkedHub, memoryStore } from './helpers.js';

const deviceId = (gladys) => gladys.externalIds('tracker', 'SN1').device;

test('discover publishes one device per tracker of the account', async () => {
  const gladys = createFakeGladys();
  const { hub } = await linkedHub();
  const devices = await hub.discover(gladys);
  assert.equal(devices.length, 1);
  assert.equal(devices[0].name, 'Rex');
});

test('discover skips a tracker the cloud fails to read', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient({
    getTracker: async () => {
      throw new Error('boom');
    },
  });
  const { hub } = await linkedHub(client);
  assert.deepEqual(await hub.discover(gladys), []);
});

test('the flashlight command reaches the cloud and publishes the feedback state', async () => {
  const gladys = createFakeGladys();
  const { hub, client } = await linkedHub();
  await hub.command(gladys, deviceId(gladys), FEATURE.FLASHLIGHT, true);
  assert.deepEqual(client.calls.at(-1), ['setLedBrightness', 'SN1', 100]);
  assert.equal(gladys.fake.states.at(-1).state, 1);
});

test('the flashlight refuses to turn on while the tracker was not seen recently', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient();
  client.raw = { ...RAW_TRACKER, led_activatable: { seen_recently: false } };
  const { hub } = await linkedHub(client);
  await hub.refreshAll(gladys);
  await assert.rejects(
    hub.command(gladys, deviceId(gladys), FEATURE.FLASHLIGHT, true),
    /seen recently/,
  );
  await hub.command(gladys, deviceId(gladys), FEATURE.FLASHLIGHT, false);
});

test('the sleep mode command reaches the cloud', async () => {
  const gladys = createFakeGladys();
  const { hub, client } = await linkedHub();
  await hub.command(gladys, deviceId(gladys), FEATURE.SLEEP_MODE, true);
  assert.deepEqual(client.calls.at(-1), ['setDeepSleep', 'SN1', true]);
});

test('a command on an unknown tracker or feature fails', async () => {
  const gladys = createFakeGladys();
  const { hub } = await linkedHub();
  await assert.rejects(hub.command(gladys, 'nope', FEATURE.FLASHLIGHT, true), /Unknown tracker/);
  await assert.rejects(hub.command(gladys, deviceId(gladys), FEATURE.BATTERY, true), /No command/);
});

test('the login is persisted: SMS first, then the access token', async () => {
  const store = memoryStore();
  const client = fakeClient();
  const hub = createHub({ client, store });
  await hub.init();
  assert.equal(hub.isLinked(), false);
  await hub.requestSmsCode('+33612345678');
  assert.deepEqual(store.peek(), { pending: { userId: 42 } });
  const trackers = await hub.verifySmsCode('1234');
  assert.equal(trackers.length, 1);
  assert.deepEqual(store.peek(), { userId: 42, accessToken: 'access-token' });
  assert.equal(hub.isLinked(), true);
});

test('verifying without a pending SMS fails', async () => {
  const hub = createHub({ client: fakeClient(), store: memoryStore() });
  await hub.init();
  await assert.rejects(hub.verifySmsCode('1234'));
});

test('reading while not linked fails instead of calling the cloud', async () => {
  const hub = createHub({ client: fakeClient(), store: memoryStore() });
  await hub.init();
  await assert.rejects(hub.refreshAll(createFakeGladys()));
});
