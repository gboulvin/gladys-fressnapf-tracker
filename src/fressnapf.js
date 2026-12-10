// -----------------------------------------------------------------------------
// Client of the Fressnapf Tracker cloud API (the one the Fressnapf app uses).
//
// Login: the phone number registered in the Fressnapf app receives an SMS
// code; verifying it gives a user access token, which lists the trackers (a
// serial number and a device token each). Everything else is per tracker.
//
// The static key below is the public application key every Fressnapf client
// ships (the Home Assistant integration uses the same one): it identifies the
// app, not the user. User secrets (access token, device tokens) are never
// logged.
// -----------------------------------------------------------------------------

const API_BASE_URL = 'https://itsmybike.cloud/api/pet_tracker/v2';
const AUTH_BASE_URL = 'https://user.iot-pet-tracking.cloud/api/app/v1';
const APP_KEY = 'FgvX_UJ7!BQRLU((1WhwFoOp';
const REQUEST_TIMEOUT_MS = 10_000;

// Machine-readable failure kinds, mapped to user messages by the callers.
export const ERROR_CODES = {
  CONNECTION: 'connection',
  AUTH: 'auth',
  INVALID_PHONE: 'invalid_phone',
  INVALID_CODE: 'invalid_code',
  API: 'api',
};

export class FressnapfError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'FressnapfError';
    this.code = code;
  }
}

/**
 * Build the client. `fetchImpl` is injectable so the tests never touch the
 * network.
 */
export function createClient({ fetchImpl = globalThis.fetch } = {}) {
  async function request(method, url, { authorization, query, body } = {}) {
    const target = new URL(url);
    for (const [key, value] of Object.entries(query ?? {})) {
      target.searchParams.set(key, String(value));
    }
    let response;
    try {
      response = await fetchImpl(target, {
        method,
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          authorization,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new FressnapfError(ERROR_CODES.CONNECTION, 'Fressnapf cloud unreachable');
    }
    if (!(response.headers.get('content-type') ?? '').includes('application/json')) {
      throw new FressnapfError(ERROR_CODES.API, `Unexpected response (HTTP ${response.status})`);
    }
    return response.json();
  }

  const appKeyAuth = `Token token=${APP_KEY}`;
  const bearerAuth = `Bearer ${APP_KEY}`;

  function raiseDeviceError(result) {
    const error = result && typeof result === 'object' ? result.error : undefined;
    if (typeof error !== 'string') {
      return;
    }
    const isAuth = /Access denied|Invalid devicetoken|user_access_token/.test(error);
    throw new FressnapfError(isAuth ? ERROR_CODES.AUTH : ERROR_CODES.API, error);
  }

  async function deviceRequest(tracker, method, path, body) {
    const result = await request(method, `${API_BASE_URL}/devices/${tracker.serial}${path}`, {
      authorization: appKeyAuth,
      query: { devicetoken: tracker.token },
      body,
    });
    raiseDeviceError(result);
    return result;
  }

  return {
    /** Send the SMS code. Resolves the pending user id. */
    async requestSmsCode(phone, locale = 'en') {
      const result = await request('POST', `${AUTH_BASE_URL}/users/request_sms_code`, {
        authorization: bearerAuth,
        body: { user: { phone, locale }, tracker_service: 'fressnapf' },
      });
      if (result?.errors) {
        if (result.errors.phone?.[0]?.error === 'invalid') {
          throw new FressnapfError(ERROR_CODES.INVALID_PHONE, 'Invalid phone number');
        }
        throw new FressnapfError(ERROR_CODES.API, 'SMS code request refused');
      }
      if (!Number.isInteger(result?.id)) {
        throw new FressnapfError(ERROR_CODES.API, 'No user id in the SMS code response');
      }
      return result.id;
    },

    /** Check the SMS code. Resolves the user access token. */
    async verifySmsCode(userId, smsCode) {
      const result = await request('POST', `${AUTH_BASE_URL}/users/verify_phone_number`, {
        authorization: bearerAuth,
        body: {
          user: {
            id: userId,
            smscode: smsCode,
            user_token: {
              push_token: '',
              app_version: '2.9.0_11',
              app_platform: 'android',
              platform_version: 30,
              phone_name: 'gladys',
            },
          },
        },
      });
      if (typeof result?.error === 'string') {
        const wrong = result.error.includes('code did not match');
        throw new FressnapfError(wrong ? ERROR_CODES.INVALID_CODE : ERROR_CODES.API, result.error);
      }
      const accessToken = result?.user_token?.access_token;
      if (typeof accessToken !== 'string') {
        throw new FressnapfError(ERROR_CODES.API, 'No access token in the response');
      }
      return accessToken;
    },

    /** The trackers of the account: `[{ serial, token }]`. */
    async getDevices(userId, accessToken) {
      const result = await request('GET', `${AUTH_BASE_URL}/devices/`, {
        authorization: appKeyAuth,
        query: { user_id: userId, user_access_token: accessToken },
      });
      if (!Array.isArray(result)) {
        raiseDeviceError(result);
        throw new FressnapfError(ERROR_CODES.API, 'Unexpected devices response');
      }
      return result.map((device) => ({ serial: device.serialnumber, token: device.token }));
    },

    /** Current state of one tracker, normalized (see normalizeTracker). */
    async getTracker(tracker) {
      return normalizeTracker(tracker.serial, await deviceRequest(tracker, 'GET', ''));
    },

    /** Flashlight: brightness 0 (off) to 100. */
    async setLedBrightness(tracker, brightness) {
      await deviceRequest(tracker, 'PUT', '/change_led_brightness', { value: brightness });
    },

    /** Sleep mode ("deep sleep"): saves battery. */
    async setDeepSleep(tracker, enabled) {
      await deviceRequest(tracker, 'PUT', '/change_deep_sleep', { value: enabled ? 1 : 0 });
    },
  };
}

/**
 * Flatten the API answer into what the integration uses. Missing optional
 * parts become null/false so callers never test for undefined.
 */
export function normalizeTracker(serial, raw) {
  const features = raw.tracker_settings?.features ?? {};
  const position = raw.position;
  return {
    serial,
    name: raw.name || serial,
    battery: Number.isFinite(raw.battery) ? raw.battery : null,
    charging: raw.charging === true,
    latitude: Number.isFinite(position?.lat) ? position.lat : null,
    longitude: Number.isFinite(position?.lng) ? position.lng : null,
    accuracy: Number.isFinite(position?.accuracy) ? position.accuracy : null,
    positionAt: position?.timestamp ?? raw.last_position_timestamp ?? null,
    lastSeen: raw.last_seen ?? raw.last_seen_timestamp ?? null,
    seenRecently: raw.led_activatable?.seen_recently === true,
    flashlightOn: (raw.led_brightness?.value ?? 0) > 0,
    sleepMode: raw.deep_sleep?.value === 1,
    supportsFlashlight: features.flash_light === true,
    supportsSleepMode: features.sleep_mode === true,
  };
}
