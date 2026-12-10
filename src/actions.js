// -----------------------------------------------------------------------------
// Manifest actions (buttons of the Configuration screen): the two-step login.
//   1. request_sms_code: the user types the phone number registered in the
//      Fressnapf app, the cloud sends an SMS;
//   2. verify_sms_code: the user types the code; the trackers are published to
//      the Discovery tab.
// The result message (multi-language object) is displayed under the button.
// ----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { ERROR_CODES, FressnapfError } from './fressnapf.js';
import { MESSAGES } from './messages.js';

const logger = createLogger({ name: 'actions' });

/** Accept "+33 6 12-34-56-78" and the like; resolves "+33612345678" or null. */
export function normalizePhone(raw) {
  const phone = String(raw ?? '').replace(/[\s().-]/g, '');
  return /^\+\d{6,15}$/.test(phone) ? phone : null;
}

// Failures the user can act on become a message; anything else is rethrown.
function describeError(err) {
  if (!(err instanceof FressnapfError)) {
    throw err;
  }
  logger.warn(`Fressnapf request failed (${err.code})`);
  switch (err.code) {
    case ERROR_CODES.INVALID_PHONE:
      return MESSAGES.invalidPhone;
    case ERROR_CODES.INVALID_CODE:
      return MESSAGES.invalidCode;
    case ERROR_CODES.CONNECTION:
      return MESSAGES.connectionFailed;
    default:
      return MESSAGES.loginFailed;
  }
}

/**
 * `onLinked(trackerCount)` runs after a successful login (index.js publishes
 * the devices and the connection status from it).
 */
export function createActions(hub, { onLinked } = {}) {
  return {
    async request_sms_code(gladys, { fields }) {
      const phone = normalizePhone(fields.phone);
      if (!phone) {
        return MESSAGES.invalidPhone;
      }
      try {
        await hub.requestSmsCode(phone);
      } catch (err) {
        return describeError(err);
      }
      return MESSAGES.smsSent;
    },

    async verify_sms_code(gladys, { fields }) {
      if (!hub.hasPendingLogin()) {
        return MESSAGES.noPendingLogin;
      }
      let trackers;
      try {
        trackers = await hub.verifySmsCode(String(fields.sms_code ?? '').trim());
      } catch (err) {
        return describeError(err);
      }
      await onLinked?.(trackers.length);
      return MESSAGES.linked(trackers.length);
    },
  };
}
