import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createSceneActions } from '../src/scenes.js';
import { BATTERY_LOW_TRIGGER, CHARGING_CHANGED_TRIGGER } from '../src/devices/tracker.js';
import { RAW_TRACKER, linkedHub } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

async function setup() {
  const gladys = createFakeGladys();
  const { hub, client } = await linkedHub();
  return { gladys, client, hub, actions: createSceneActions(hub) };
}

function assertDeclaredOutputs(key, outputs) {
  const declared = keysOf(declarationOf('scene_actions', key).outputs);
  for (const name of Object.keys(outputs)) {
    assert.ok(declared.includes(name), `output "${name}" is not declared, the core would drop it`);
  }
}

test('refresh_trackers reads every tracker and returns the count', async () => {
  const { gladys, actions } = await setup();
  const outputs = await actions.refresh_trackers(gladys);
  assert.deepEqual(outputs, { refreshed: 1 });
  assertDeclaredOutputs('refresh_trackers', outputs);
  assert.equal(gladys.fake.states.length, 5);
});

test('set_flashlight and set_sleep_mode run on the chosen tracker', async () => {
  const { gladys, client, actions } = await setup();
  const device = gladys.externalIds('tracker', 'SN1').device;
  const light = await actions.set_flashlight(gladys, { fields: { device, enabled: true } });
  assert.deepEqual(client.calls.at(-1), ['setLedBrightness', 'SN1', 100]);
  assertDeclaredOutputs('set_flashlight', light);
  const sleep = await actions.set_sleep_mode(gladys, { fields: { device, enabled: false } });
  assert.deepEqual(client.calls.at(-1), ['setDeepSleep', 'SN1', false]);
  assertDeclaredOutputs('set_sleep_mode', sleep);
});

test('a scene action on an unknown tracker fails, so the scene logs it', async () => {
  const { gladys, actions } = await setup();
  await assert.rejects(
    actions.set_flashlight(gladys, { fields: { device: 'nope', enabled: true } }),
    /Unknown tracker/,
  );
});

test('trigger data only carries keys the triggers declare, as primitives', async () => {
  const { gladys, client, hub } = await setup();
  const device = { external_id: gladys.externalIds('tracker', 'SN1').device };
  await hub.refreshAll(gladys);
  client.raw = { ...RAW_TRACKER, battery: 10, charging: true };
  // Make the second read due: the 10 s floor applies to refreshAll only.
  await hub.poll(gladys, device, { poll_frequency: 0 });
  const keys = gladys.fake.sceneEvents.map((event) => event.key).sort();
  assert.deepEqual(keys, [BATTERY_LOW_TRIGGER, CHARGING_CHANGED_TRIGGER].sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declarationOf('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.notEqual(typeof value, 'object');
    }
    assert.equal(data.device, device.external_id, 'a devices filter stores the external_id');
  }
  const charging = gladys.fake.sceneEvents.find((e) => e.key === CHARGING_CHANGED_TRIGGER);
  const options = declarationOf('scene_triggers', CHARGING_CHANGED_TRIGGER).fields.find(
    (field) => field.key === 'state',
  ).options;
  assert.ok(options.some((option) => option.value === charging.data.state));
});
