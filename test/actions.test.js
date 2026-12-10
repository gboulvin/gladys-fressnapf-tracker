import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createActions, normalizePhone } from '../src/actions.js';
import { ERROR_CODES, FressnapfError } from '../src/fressnapf.js';
import { createHub } from '../src/hub.js';
import { fakeClient, memoryStore } from './helpers.js';

async function setup(clientOverrides) {
  const hub = createHub({ client: fakeClient(clientOverrides), store: memoryStore() });
  await hub.init();
  const linked = [];
  const actions = createActions(hub, { onLinked: async (count) => linked.push(count) });
  return { actions, linked };
}

test('normalizePhone accepts international numbers and rejects the rest', () => {
  assert.equal(normalizePhone('+33 6 12-34-56-78'), '+33612345678');
  assert.equal(normalizePhone('0612345678'), null);
  assert.equal(normalizePhone(undefined), null);
});

test('the two-step login links the account and reports the trackers found', async () => {
  const { actions, linked } = await setup();
  assert.match(
    (await actions.request_sms_code(null, { fields: { phone: '+33612345678' } })).en,
    /SMS sent/,
  );
  const result = await actions.verify_sms_code(null, { fields: { sms_code: ' 1234 ' } });
  assert.match(result.en, /1 tracker/);
  assert.deepEqual(linked, [1]);
});

test('every result is available in the four languages', async () => {
  const { actions } = await setup();
  const result = await actions.request_sms_code(null, { fields: { phone: 'bad' } });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(result[lang], lang);
  }
});

test('an invalid phone number is explained without calling the cloud', async () => {
  const { actions } = await setup();
  assert.match(
    (await actions.request_sms_code(null, { fields: { phone: '0612' } })).en,
    /Invalid phone/,
  );
});

test('a code without a prior SMS request is refused', async () => {
  const { actions } = await setup();
  assert.match((await actions.verify_sms_code(null, { fields: { sms_code: '1' } })).en, /first/);
});

test('cloud failures become a message, other errors are rethrown', async () => {
  const failing = (error) => ({
    requestSmsCode: async () => {
      throw error;
    },
  });
  let { actions } = await setup(failing(new FressnapfError(ERROR_CODES.CONNECTION, 'x')));
  assert.match(
    (await actions.request_sms_code(null, { fields: { phone: '+33612345678' } })).en,
    /unreachable/,
  );
  ({ actions } = await setup(failing(new FressnapfError(ERROR_CODES.INVALID_PHONE, 'x'))));
  assert.match(
    (await actions.request_sms_code(null, { fields: { phone: '+33612345678' } })).en,
    /Invalid phone/,
  );
  ({ actions } = await setup(failing(new Error('bug'))));
  await assert.rejects(
    actions.request_sms_code(null, { fields: { phone: '+33612345678' } }),
    /bug/,
  );
});

test('a wrong SMS code is explained', async () => {
  const { actions } = await setup({
    verifySmsCode: async () => {
      throw new FressnapfError(ERROR_CODES.INVALID_CODE, 'x');
    },
  });
  await actions.request_sms_code(null, { fields: { phone: '+33612345678' } });
  assert.match(
    (await actions.verify_sms_code(null, { fields: { sms_code: '0' } })).en,
    /Wrong SMS code/,
  );
});
