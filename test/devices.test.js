import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeTracker } from '../src/fressnapf.js';
import {
  BATTERY_LOW_TRIGGER,
  CHARGING_CHANGED_TRIGGER,
  FEATURE,
  tracker,
} from '../src/devices/tracker.js';
import { RAW_TRACKER, linkedHub } from './helpers.js';

const reading = (patch = {}) => normalizeTracker('SN1', { ...RAW_TRACKER, ...patch });

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does.
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices([tracker.buildDevice(gladys, reading())]);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  const device = tracker.buildDevice(gladys, reading());
  assert.equal(device.features.length, 5);
  for (const feature of device.features) {
    assert.ok(feature.name.length > 0, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), 'min/max');
    assert.ok(feature.min <= feature.max);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('a tracker without flashlight nor sleep mode only gets the read-only features', () => {
  const gladys = createFakeGladys();
  const device = tracker.buildDevice(gladys, reading({ tracker_settings: {} }));
  assert.equal(device.features.length, 3);
  assert.ok(device.features.every((feature) => feature.read_only));
});

test('the external id comes from the serial number, never from the name', () => {
  const gladys = createFakeGladys();
  const a = tracker.buildDevice(gladys, reading({ name: 'Rex' }));
  const b = tracker.buildDevice(gladys, reading({ name: 'Renamed' }));
  assert.equal(a.external_id, b.external_id);
  assert.equal(a.external_id, gladys.externalIds('tracker', 'SN1').device);
});

test('the states cover the position, battery, charging and the controls', () => {
  const gladys = createFakeGladys();
  const states = tracker.buildStates(gladys, reading({ charging: true }));
  const byId = Object.fromEntries(
    states.map((s) => [s.device_feature_external_id, s.state ?? s.text]),
  );
  const id = (key) => gladys.externalIds('tracker', 'SN1').feature(key);
  assert.equal(byId[id(FEATURE.BATTERY)], 80);
  assert.equal(byId[id(FEATURE.CHARGING)], 1);
  assert.equal(byId[id(FEATURE.POSITION)], '48.85, 2.35');
  assert.equal(byId[id(FEATURE.FLASHLIGHT)], 0);
  assert.equal(byId[id(FEATURE.SLEEP_MODE)], 0);
});

test('a tracker without a position publishes no position state', () => {
  const gladys = createFakeGladys();
  const states = tracker.buildStates(gladys, reading({ position: null }));
  assert.ok(!states.some((s) => s.device_feature_external_id.endsWith(FEATURE.POSITION)));
});

test('events fire once per transition, none on the first reading', () => {
  const gladys = createFakeGladys();
  assert.deepEqual(tracker.detectEvents(gladys, undefined, reading({ battery: 5 })), []);
  const events = tracker.detectEvents(gladys, reading({ battery: 25 }), reading({ battery: 20 }));
  assert.deepEqual(
    events.map((e) => e.key),
    [BATTERY_LOW_TRIGGER],
  );
  assert.deepEqual(
    tracker.detectEvents(gladys, reading({ battery: 20 }), reading({ battery: 15 })),
    [],
  );
  const charging = tracker.detectEvents(gladys, reading(), reading({ charging: true }));
  assert.equal(charging[0].key, CHARGING_CHANGED_TRIGGER);
  assert.equal(charging[0].data.state, 'charging');
});

test('a poll publishes the states, and is skipped until the interval has elapsed', async (t) => {
  const gladys = createFakeGladys();
  const { hub } = await linkedHub();
  const device = { external_id: gladys.externalIds('tracker', 'SN1').device };
  const config = { poll_frequency: 300 };
  assert.equal(await hub.poll(gladys, device, config), true);
  assert.equal(gladys.fake.states.length, 5);
  assert.equal(await hub.poll(gladys, device, config), false, 'not due yet');
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 301_000 });
  assert.equal(await hub.poll(gladys, device, config), true, 'due again');
});

test('a poll fires the battery_low event on the transition only', async (t) => {
  const gladys = createFakeGladys();
  const { hub, client } = await linkedHub();
  const device = { external_id: gladys.externalIds('tracker', 'SN1').device };
  const config = { poll_frequency: 60 };
  await hub.poll(gladys, device, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first reading: nothing to compare');
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 61_000 });
  client.raw = { ...RAW_TRACKER, battery: 10 };
  await hub.poll(gladys, device, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [BATTERY_LOW_TRIGGER],
  );
  t.mock.timers.setTime(Date.now() + 61_000);
  await hub.poll(gladys, device, config);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'still low: no second event');
});

test('an unknown device is not polled', async () => {
  const gladys = createFakeGladys();
  const { hub } = await linkedHub();
  assert.equal(await hub.poll(gladys, { external_id: 'nope' }, { poll_frequency: 60 }), false);
});
