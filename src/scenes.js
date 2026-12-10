// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`): operations a scene author places in
// a scene, with parameters and scalar outputs. index.js registers each entry
// with `gladys.onSceneAction(key, ...)`.
//
// Scene TRIGGERS go the other way (battery low, charging changed): the hub
// fires them with publishSceneEvent when a reading shows the transition, see
// detectEvents in src/devices/tracker.js. A scene action never fires one.
//
// Throwing fails THIS action only: the scene logs it and continues.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/tracker.js';

const logger = createLogger({ name: 'scenes' });

export function createSceneActions(hub) {
  return {
    // Read every tracker now instead of waiting for the next poll.
    async refresh_trackers(gladys) {
      logger.info('Scene action refresh_trackers');
      return { refreshed: await hub.refreshAll(gladys) };
    },

    // Flashlight on/off, to help find the pet in the dark.
    async set_flashlight(gladys, { fields }) {
      logger.info('Scene action set_flashlight');
      await hub.command(gladys, fields.device, FEATURE.FLASHLIGHT, fields.enabled !== false);
      return { done: true };
    },

    // Sleep mode on/off, to save battery.
    async set_sleep_mode(gladys, { fields }) {
      logger.info('Scene action set_sleep_mode');
      await hub.command(gladys, fields.device, FEATURE.SLEEP_MODE, fields.enabled !== false);
      return { done: true };
    },
  };
}
