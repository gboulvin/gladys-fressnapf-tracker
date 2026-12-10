// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. The login itself (phone number, SMS code) is
// not a config field: it goes through the manifest `actions`, see index.js.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest config_schema.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of a tracker. Gladys polls once a minute at most:
  // slower intervals are applied by skipping polls (see Hub.poll).
  poll_frequency: 300,
};

export const MIN_POLL_FREQUENCY = 60;
export const MAX_POLL_FREQUENCY = 3600;

/**
 * Merge the user config with the defaults and clamp the interval, so the rest
 * of the code never deals with `undefined`, strings or absurd values.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const requested = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  const frequency = Number.isFinite(requested) ? requested : DEFAULT_CONFIG.poll_frequency;
  return {
    poll_frequency: Math.min(MAX_POLL_FREQUENCY, Math.max(MIN_POLL_FREQUENCY, frequency)),
  };
}
