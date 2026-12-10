// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration "Fressnapf Tracker".
//
// SDK wiring only: the handlers are registered BEFORE connect(), the logic
// lives in src/. The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createActions } from './src/actions.js';
import { normalizeConfig } from './src/config.js';
import { FEATURE } from './src/devices/tracker.js';
import { createClient } from './src/fressnapf.js';
import { createHub } from './src/hub.js';
import { MESSAGES } from './src/messages.js';
import { createSceneActions } from './src/scenes.js';
import { createSessionStore } from './src/session.js';
import { createWidgets, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const hub = createHub({ client: createClient(), store: createSessionStore() });

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

async function publishTrackers() {
  await gladys.publishDiscoveredDevices(await hub.discover(gladys));
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the trackers of the account');
  if (!hub.isLinked()) {
    logger.info('No account linked yet: nothing to publish');
    return;
  }
  await publishTrackers();
});

// --- Commands: flashlight and sleep mode -------------------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  // The feature key is the end of its external_id (see gladys.externalIds).
  const key = [FEATURE.FLASHLIGHT, FEATURE.SLEEP_MODE].find((k) => feature.external_id.endsWith(k));
  if (!key) {
    // Throw: the SDK sends a success:false acknowledgement to Gladys.
    throw new Error(`No command handler for ${feature.external_id}`);
  }
  await hub.command(gladys, device.external_id, key, value === 1);
});

// --- Polling: Gladys asks to refresh a device --------------------------------
gladys.onPoll(async (device) => {
  if (!hub.isLinked()) {
    return;
  }
  if (!(await hub.poll(gladys, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// --- Manifest actions: the SMS login -----------------------------------------
const actions = createActions(hub, {
  onLinked: async () => {
    await publishTrackers();
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  },
});
for (const [actionKey, handler] of Object.entries(actions)) {
  gladys.onAction(actionKey, (fields) => handler(gladys, { fields }));
}

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(createSceneActions(hub))) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(createWidgets(hub))) {
  gladys.onWidgetGet(widgetKey, () => widget.get(gladys));
  gladys.onWidgetAction(widgetKey, (actionKey, params) =>
    widget.action(gladys, { actionKey, params }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await hub.init();
    if (hub.isLinked()) {
      await publishTrackers();
      refreshWidgets(gladys);
    }
    // Application-level status shown in the Configuration screen: running but
    // not linked yet is a state the user must see.
    await gladys.setConnectionStatus(
      hub.isLinked(),
      hub.isLinked() ? undefined : MESSAGES.notLinked,
    );
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, MESSAGES.initFailed).catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Fressnapf Tracker integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
