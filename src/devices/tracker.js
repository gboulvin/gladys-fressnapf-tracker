// -----------------------------------------------------------------------------
// Device type: FRESSNAPF TRACKER (one device per GPS collar).
//
// Features: battery, charging, position (text "lat, lng"), and, when the
// tracker supports them, the flashlight and the sleep mode (both controllable).
// The external id is built from the tracker serial number, which the Fressnapf
// cloud gives and never changes: never from the pet name.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'tracker';

// Feature keys: forever (Gladys keys history and scenes on them).
export const FEATURE = {
  BATTERY: 'battery',
  CHARGING: 'charging',
  POSITION: 'position',
  FLASHLIGHT: 'flashlight',
  SLEEP_MODE: 'sleep-mode',
};

// Scene trigger keys, declared in the manifest `scene_triggers`.
export const BATTERY_LOW_TRIGGER = 'battery_low';
export const CHARGING_CHANGED_TRIGGER = 'charging_changed';
export const BATTERY_LOW_THRESHOLD = 20;

export const tracker = {
  key: DEVICE_TYPE,
  sceneTriggers: [BATTERY_LOW_TRIGGER, CHARGING_CHANGED_TRIGGER],

  deviceExternalId(gladys, serial) {
    return gladys.externalIds(DEVICE_TYPE, serial).device;
  },

  featureExternalId(gladys, serial, key) {
    return gladys.externalIds(DEVICE_TYPE, serial).feature(key);
  },

  /** Discovery payload of one tracker (`data` comes from normalizeTracker). */
  buildDevice(gladys, data) {
    const ids = gladys.externalIds(DEVICE_TYPE, data.serial);
    const features = [
      {
        name: 'Battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Charging',
        external_id: ids.feature(FEATURE.CHARGING),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.CHARGING,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Position',
        external_id: ids.feature(FEATURE.POSITION),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        // A text feature has no range, but the columns stay mandatory.
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ];
    if (data.supportsFlashlight) {
      features.push({
        name: 'Flashlight',
        external_id: ids.feature(FEATURE.FLASHLIGHT),
        category: DEVICE_FEATURE_CATEGORIES.LIGHT,
        type: DEVICE_FEATURE_TYPES.LIGHT.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      });
    }
    if (data.supportsSleepMode) {
      features.push({
        name: 'Sleep mode',
        external_id: ids.feature(FEATURE.SLEEP_MODE),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      });
    }
    return {
      name: data.name,
      external_id: ids.device,
      // Gladys polls once a minute at most; the user's interval is applied by
      // skipping polls (Hub.poll).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features,
    };
  },

  /** States to publish for a reading, only for the features the device has. */
  buildStates(gladys, data) {
    const ids = gladys.externalIds(DEVICE_TYPE, data.serial);
    const states = [];
    if (data.battery !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.BATTERY),
        state: data.battery,
      });
    }
    states.push({
      device_feature_external_id: ids.feature(FEATURE.CHARGING),
      state: data.charging ? 1 : 0,
    });
    if (data.latitude !== null && data.longitude !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.POSITION),
        // A text feature publishes `text`, not `state`.
        text: `${data.latitude}, ${data.longitude}`,
      });
    }
    if (data.supportsFlashlight) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.FLASHLIGHT),
        state: data.flashlightOn ? 1 : 0,
      });
    }
    if (data.supportsSleepMode) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.SLEEP_MODE),
        state: data.sleepMode ? 1 : 0,
      });
    }
    return states;
  },

  /**
   * Scene events for a reading: one per TRANSITION (battery crossing the
   * threshold, charging starting or stopping), never one per poll, and none
   * for the first reading (nothing to compare with). `data` is flat and only
   * carries keys the trigger declares.
   */
  detectEvents(gladys, previous, current) {
    if (!previous) {
      return [];
    }
    const device = gladys.externalIds(DEVICE_TYPE, current.serial).device;
    const base = { device, tracker_name: current.name, battery: current.battery };
    const events = [];
    if (
      previous.battery !== null &&
      current.battery !== null &&
      previous.battery > BATTERY_LOW_THRESHOLD &&
      current.battery <= BATTERY_LOW_THRESHOLD
    ) {
      events.push({ key: BATTERY_LOW_TRIGGER, data: base });
    }
    if (previous.charging !== current.charging) {
      events.push({
        key: CHARGING_CHANGED_TRIGGER,
        data: { ...base, state: current.charging ? 'charging' : 'not_charging' },
      });
    }
    return events;
  },
};
