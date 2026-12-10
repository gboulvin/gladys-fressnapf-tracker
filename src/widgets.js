// -----------------------------------------------------------------------------
// Dashboard widget `trackers`: battery tiles (live, bound to the device
// features), a status list (charging, seen recently) and a refresh button.
// The content budget is 6 tiles and one status list of 10 rows at most: the
// widget shows the first 5 trackers, enough for a household.
//
// Check the content in the tests with `validateWidgetContent`.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, tracker as trackerDevice } from './devices/tracker.js';
import { MESSAGES } from './messages.js';

export const TRACKERS_WIDGET = 'trackers';
const ACTIONS = { REFRESH: 'refresh' };
const MAX_TRACKERS = 5;

function statusOf(reading) {
  if (reading.charging) {
    return { value: MESSAGES.charging, color: WIDGET_COLORS.INFO };
  }
  return reading.seenRecently
    ? { value: MESSAGES.seenRecently, color: WIDGET_COLORS.SUCCESS }
    : { value: MESSAGES.notSeenRecently, color: WIDGET_COLORS.WARNING };
}

export function createWidgets(hub) {
  return {
    [TRACKERS_WIDGET]: {
      async get(gladys) {
        const readings = hub.readings().slice(0, MAX_TRACKERS);
        if (readings.length === 0) {
          return {
            ttl_seconds: 60,
            components: [{ type: 'text', text: MESSAGES.notLinked, variant: 'body' }],
          };
        }
        return {
          ttl_seconds: 120,
          components: [
            // Device-bound tiles are live: no TTL or nudge involved.
            ...readings.map((reading) => ({
              type: 'value',
              label: reading.name.slice(0, 24),
              icon: 'battery-charging',
              device_feature: trackerDevice.featureExternalId(
                gladys,
                reading.serial,
                FEATURE.BATTERY,
              ),
            })),
            {
              type: 'status',
              items: readings.map((reading) => ({
                label: reading.name.slice(0, 40),
                icon: 'map-pin',
                ...statusOf(reading),
              })),
            },
            {
              type: 'button',
              label: MESSAGES.refresh,
              icon: 'refresh-cw',
              style: 'secondary',
              action: { key: ACTIONS.REFRESH },
            },
          ],
        };
      },

      async action(gladys, { actionKey }) {
        if (actionKey === ACTIONS.REFRESH) {
          return MESSAGES.refreshed(await hub.refreshAll(gladys));
        }
        // Throwing acks the action as failed: the message reaches the user.
        throw new Error(`Unknown widget action: ${actionKey}`);
      },
    },
  };
}

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  gladys.requestWidgetRefresh(TRACKERS_WIDGET);
}
