import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERROR_CODES, createClient, normalizeTracker } from '../src/fressnapf.js';
import { RAW_TRACKER } from './helpers.js';

// A scripted fetch: no test touches the network.
function scripted(body, { json = true } = {}) {
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url: String(url), init });
    return {
      status: 200,
      headers: { get: () => (json ? 'application/json' : 'text/html') },
      json: async () => body,
    };
  };
  return { fetchImpl, requests };
}

test('requestSmsCode posts the phone and resolves the user id', async () => {
  const { fetchImpl, requests } = scripted({ id: 7 });
  assert.equal(await createClient({ fetchImpl }).requestSmsCode('+33612345678'), 7);
  assert.match(requests[0].url, /request_sms_code$/);
  assert.equal(JSON.parse(requests[0].init.body).user.phone, '+33612345678');
});

test('an invalid phone is reported with its own code', async () => {
  const { fetchImpl } = scripted({ errors: { phone: [{ error: 'invalid' }] } });
  await assert.rejects(createClient({ fetchImpl }).requestSmsCode('+1'), {
    code: ERROR_CODES.INVALID_PHONE,
  });
});

test('a wrong SMS code is reported with its own code', async () => {
  const { fetchImpl } = scripted({ error: 'The code did not match' });
  await assert.rejects(createClient({ fetchImpl }).verifySmsCode(1, '0'), {
    code: ERROR_CODES.INVALID_CODE,
  });
});

test('verifySmsCode resolves the access token', async () => {
  const { fetchImpl } = scripted({ user_token: { access_token: 'abc' } });
  assert.equal(await createClient({ fetchImpl }).verifySmsCode(1, '123456'), 'abc');
});

test('getDevices maps serial numbers and tokens', async () => {
  const { fetchImpl, requests } = scripted([{ serialnumber: 'SN1', token: 't' }]);
  assert.deepEqual(await createClient({ fetchImpl }).getDevices(1, 'abc'), [
    { serial: 'SN1', token: 't' },
  ]);
  assert.match(requests[0].url, /user_id=1/);
});

test('getTracker normalizes the reading and sends the device token', async () => {
  const { fetchImpl, requests } = scripted(RAW_TRACKER);
  const data = await createClient({ fetchImpl }).getTracker({ serial: 'SN1', token: 'tok' });
  assert.equal(data.battery, 80);
  assert.equal(data.supportsFlashlight, true);
  assert.match(requests[0].url, /devices\/SN1\?devicetoken=tok/);
});

test('an access-denied answer is an auth error', async () => {
  const { fetchImpl } = scripted({ error: 'Access denied' });
  await assert.rejects(createClient({ fetchImpl }).getTracker({ serial: 'S', token: 't' }), {
    code: ERROR_CODES.AUTH,
  });
});

test('a network failure and a non-JSON answer are told apart', async () => {
  const down = createClient({
    fetchImpl: async () => {
      throw new Error('down');
    },
  });
  await assert.rejects(down.getDevices(1, 'a'), { code: ERROR_CODES.CONNECTION });
  const html = createClient({ fetchImpl: scripted('x', { json: false }).fetchImpl });
  await assert.rejects(html.getDevices(1, 'a'), { code: ERROR_CODES.API });
});

test('the LED and sleep commands send the expected values', async () => {
  const { fetchImpl, requests } = scripted({});
  const client = createClient({ fetchImpl });
  const tracker = { serial: 'SN1', token: 't' };
  await client.setLedBrightness(tracker, 100);
  await client.setDeepSleep(tracker, true);
  assert.deepEqual(JSON.parse(requests[0].init.body), { value: 100 });
  assert.deepEqual(JSON.parse(requests[1].init.body), { value: 1 });
  assert.equal(requests[0].init.method, 'PUT');
});

test('normalizeTracker tolerates a sparse answer', () => {
  const data = normalizeTracker('SN9', { name: '' });
  assert.equal(data.name, 'SN9');
  assert.equal(data.battery, null);
  assert.equal(data.latitude, null);
  assert.equal(data.supportsFlashlight, false);
});
