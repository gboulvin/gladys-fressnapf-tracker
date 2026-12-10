import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createHub } from '../src/hub.js';
import { TRACKERS_WIDGET, createWidgets, refreshWidgets } from '../src/widgets.js';
import { RAW_TRACKER, fakeClient, linkedHub, memoryStore } from './helpers.js';

async function setup(raw) {
  const gladys = createFakeGladys();
  const client = fakeClient();
  if (raw) client.raw = raw;
  const { hub } = await linkedHub(client);
  await hub.refreshAll(gladys);
  return { gladys, widget: createWidgets(hub)[TRACKERS_WIDGET] };
}

test('the content is rendered exactly as sent', async () => {
  const { gladys, widget } = await setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys)), []);
});

test('the live tiles reference features the tracker publishes', async () => {
  const { gladys, widget } = await setup();
  const published = new Set(gladys.fake.states.map((s) => s.device_feature_external_id));
  const tiles = (await widget.get(gladys)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(published.has(tile.device_feature), tile.device_feature);
  }
});

test('the status shows charging, seen recently and not seen lately', async () => {
  const valueOf = async (raw) => {
    const { gladys, widget } = await setup(raw);
    const status = (await widget.get(gladys)).components.find((c) => c.type === 'status');
    return status.items[0];
  };
  assert.equal((await valueOf({ ...RAW_TRACKER, charging: true })).value.en, 'Charging');
  assert.equal((await valueOf(RAW_TRACKER)).color, 'success');
  const lost = await valueOf({ ...RAW_TRACKER, led_activatable: { seen_recently: false } });
  assert.equal(lost.color, 'warning');
});

test('without an account the widget explains what to do', async () => {
  const hub = createHub({ client: fakeClient(), store: memoryStore() });
  await hub.init();
  const content = await createWidgets(hub)[TRACKERS_WIDGET].get(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.match(content.components[0].text.en, /No Fressnapf account/);
});

test('the refresh button is handled and answers a short toast', async () => {
  const { gladys, widget } = await setup();
  const buttons = (await widget.get(gladys)).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 1);
  const toast = await widget.action(gladys, { actionKey: buttons[0].action.key });
  assert.ok(toast.en && toast.en.length <= 200);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, widget } = await setup();
  await assert.rejects(widget.action(gladys, { actionKey: 'unknown' }), /Unknown widget action/);
});

test('refreshWidgets nudges the widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, [TRACKERS_WIDGET]);
});
