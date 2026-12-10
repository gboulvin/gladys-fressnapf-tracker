// -----------------------------------------------------------------------------
// Device registry. The integration has one device type (the tracker); the
// trackers themselves come from the Fressnapf account, see src/hub.js.
// -----------------------------------------------------------------------------

import { tracker } from './tracker.js';

export const DEVICE_BLUEPRINTS = [tracker];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);
