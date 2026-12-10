// -----------------------------------------------------------------------------
// The hub owns the runtime state: the login session, the trackers of the
// account (serial + device token), their last reading and the poll pacing.
// Handlers (poll, commands, scene actions, widget) all go through it, so the
// cloud is read and written in one place.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { ERROR_CODES, FressnapfError } from './fressnapf.js';
import { FEATURE, tracker as trackerDevice } from './devices/tracker.js';
import { MESSAGES } from './messages.js';

const logger = createLogger({ name: 'hub' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = 30_000;
// The cloud is not meant to be hammered: never read one tracker more than once
// per 10 s, whatever triggers it (widget button, scene, poll).
const MIN_READ_INTERVAL_MS = 10_000;

export function createHub({ client, store }) {
  let session = {};
  // serial -> { serial, token }
  const accounts = new Map();
  // serial -> last normalized reading
  const readings = new Map();
  const lastReads = new Map();

  function requireLinked() {
    if (!session.accessToken) {
      throw new FressnapfError(ERROR_CODES.AUTH, 'No Fressnapf account linked');
    }
  }

  async function loadTrackers() {
    requireLinked();
    const devices = await client.getDevices(session.userId, session.accessToken);
    accounts.clear();
    for (const device of devices) {
      accounts.set(device.serial, device);
    }
    return devices;
  }

  async function ensureTrackers() {
    if (accounts.size === 0) {
      await loadTrackers();
    }
  }

  async function resolveSerial(gladys, externalId) {
    await ensureTrackers();
    return [...accounts.keys()].find(
      (serial) => trackerDevice.deviceExternalId(gladys, serial) === externalId,
    );
  }

  async function read(gladys, serial) {
    const reading = await client.getTracker(accounts.get(serial));
    const previous = readings.get(serial);
    readings.set(serial, reading);
    lastReads.set(serial, Date.now());
    await gladys.publishStates(trackerDevice.buildStates(gladys, reading));
    for (const { key, data } of trackerDevice.detectEvents(gladys, previous, reading)) {
      // A scene event is a bonus: its failure must not fail the reading.
      await gladys.publishSceneEvent(key, data).catch((err) => {
        logger.warn(`Scene event ${key} refused: ${err.message}`);
      });
    }
    gladys.requestWidgetRefresh('trackers');
    return reading;
  }

  return {
    async init() {
      session = await store.load();
    },

    isLinked: () => Boolean(session.accessToken),
    hasPendingLogin: () => Boolean(session.pending),

    /** Start the login: the cloud sends an SMS to the phone number. */
    async requestSmsCode(phone) {
      const userId = await client.requestSmsCode(phone);
      session = { pending: { userId } };
      await store.save(session);
    },

    /** Finish the login with the SMS code. Resolves the trackers found. */
    async verifySmsCode(smsCode) {
      if (!session.pending) {
        throw new FressnapfError(ERROR_CODES.INVALID_CODE, 'No SMS code was requested');
      }
      const { userId } = session.pending;
      const accessToken = await client.verifySmsCode(userId, smsCode);
      session = { userId, accessToken };
      await store.save(session);
      return loadTrackers();
    },

    /** Discovery payloads of every tracker of the account. */
    async discover(gladys) {
      await loadTrackers();
      const devices = [];
      for (const serial of accounts.keys()) {
        try {
          const reading = await client.getTracker(accounts.get(serial));
          readings.set(serial, reading);
          devices.push(trackerDevice.buildDevice(gladys, reading));
        } catch (err) {
          logger.warn(`Tracker ${serial} skipped: ${err.message}`);
        }
      }
      return devices;
    },

    /** Read every tracker now (scene action, widget button). Resolves the count. */
    async refreshAll(gladys) {
      await ensureTrackers();
      let count = 0;
      for (const serial of accounts.keys()) {
        if (Date.now() - (lastReads.get(serial) ?? -Infinity) >= MIN_READ_INTERVAL_MS) {
          await read(gladys, serial);
        }
        count += 1;
      }
      return count;
    },

    /**
     * Poll one device at the interval the user chose. Resolves true when it
     * was read, false when skipped (not due yet, or unknown device).
     */
    async poll(gladys, device, config) {
      const serial = await resolveSerial(gladys, device.external_id);
      if (!serial) {
        return false;
      }
      const elapsed = Date.now() - (lastReads.get(serial) ?? -Infinity);
      if (elapsed < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) {
        return false;
      }
      await read(gladys, serial);
      return true;
    },

    /** Switch the flashlight or the sleep mode of the tracker behind `externalId`. */
    async command(gladys, externalId, featureKey, on) {
      const serial = await resolveSerial(gladys, externalId);
      if (!serial) {
        throw new Error(MESSAGES.unknownTracker.en);
      }
      const account = accounts.get(serial);
      if (featureKey === FEATURE.FLASHLIGHT) {
        if (on && readings.get(serial)?.seenRecently === false) {
          throw new Error(MESSAGES.flashlightNeedsSeen.en);
        }
        await client.setLedBrightness(account, on ? 100 : 0);
      } else if (featureKey === FEATURE.SLEEP_MODE) {
        await client.setDeepSleep(account, on);
      } else {
        throw new Error(`No command for feature ${featureKey}`);
      }
      // Feedback: publish the state the cloud accepted.
      await gladys.publishState(
        trackerDevice.featureExternalId(gladys, serial, featureKey),
        on ? 1 : 0,
      );
    },

    /** Last readings, for the widget. */
    readings: () => [...readings.values()],
  };
}
