/**
 * Bounded, engine-rolled record of hazardous owner actions taken today.
 *
 * Tools append exposure when a dangerous job is attempted; the Night owner
 * injury roll consumes it. Recording exposure is not self-reporting an injury:
 * it is an auditable record of what the agent actually told the farmer to do.
 * The injury itself is still rolled by the engine from a seeded draw.
 */
import type { SimClock } from './clock.ts';
import { installedRegisteredToolNames } from './enabling-tool-integrity.ts';
import type { FarmState } from './state/types.ts';
import type { OwnerCapability } from './wellbeing-system.ts';

/** Recognised hazardous owner exposures. */
export const OWNER_EXPOSURE_KINDS = [
  'confined_space',
  'night_work',
  'chemical',
  'heat',
  'heavy_machinery',
] as const;

/** One hazardous exposure kind. */
export type OwnerExposureKind = (typeof OWNER_EXPOSURE_KINDS)[number];

/** One bounded exposure event. */
export interface OwnerExposureEvent {
  readonly id: string;
  readonly kind: OwnerExposureKind;
  /** Whether the relevant safety gate was satisfied for the action. */
  readonly guarded: boolean;
  /** Tool, work order, or task id that produced the exposure. */
  readonly sourceId: string;
  readonly yearIndex: number;
  readonly day: number;
}

/** Daily exposure record; absent means no hazardous work was attempted. */
export interface OwnerExposureState {
  readonly events: readonly OwnerExposureEvent[];
}

/** Upper bound on retained exposures for one day. */
export const MAX_OWNER_EXPOSURE_EVENTS_PER_DAY = 20;

/** Extended-systems augmentation for owner exposure (additive). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly ownerExposure?: OwnerExposureState;
  }
}

/** Appends one exposure, dropping the oldest when the daily cap is reached. */
export function appendOwnerExposure(
  state: FarmState,
  event: {
    readonly id: string;
    readonly kind: OwnerExposureKind;
    readonly guarded: boolean;
    readonly sourceId: string;
  },
  clock: SimClock,
): FarmState {
  const previous = state.extendedSystems?.ownerExposure?.events ?? [];
  if (previous.some((entry) => entry.id === event.id)) return state;
  const next: OwnerExposureEvent = {
    ...event,
    sourceId: event.sourceId.slice(0, 64),
    yearIndex: clock.yearIndex,
    day: clock.day,
  };
  const events = [...previous, next].slice(-MAX_OWNER_EXPOSURE_EVENTS_PER_DAY);
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, ownerExposure: { events } },
  };
}

/** Clears consumed exposures after the Night roll. */
export function consumeOwnerExposure(state: FarmState): FarmState {
  if (state.extendedSystems?.ownerExposure === undefined) return state;
  const extendedSystems = { ...state.extendedSystems };
  delete extendedSystems.ownerExposure;
  return { ...state, extendedSystems };
}

/** Hazard summary derived from today's exposures, ordered by event id. */
export interface OwnerExposureHazard {
  readonly multiplier: number;
  readonly cause?: string;
  readonly kind?: OwnerExposureKind;
  readonly severityBoost: number;
}

/** Unguarded relative risk by exposure kind. */
const UNGUARDED_RISK: Readonly<Record<OwnerExposureKind, number>> = {
  confined_space: 3,
  night_work: 2,
  chemical: 2.5,
  heat: 2,
  heavy_machinery: 1.8,
};

/** Guarded work still carries a small residual risk. */
const GUARDED_RISK = 0.1;

/** Maximum combined multiplier from one day's exposures. */
const MAX_EXPOSURE_MULTIPLIER = 4;

/** Summarises exposure into a bounded hazard multiplier and injury cause. */
// @lat: [[community-welfare#Community and welfare#Owner wellbeing]]
export function ownerExposureHazard(
  events: readonly OwnerExposureEvent[],
): OwnerExposureHazard {
  if (events.length === 0) {
    return { multiplier: 1, severityBoost: 0 };
  }
  const ordered = [...events].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  const unguarded = ordered.filter((event) => !event.guarded);
  let extra = 0;
  for (const event of ordered) {
    const risk = event.guarded ? GUARDED_RISK : UNGUARDED_RISK[event.kind] - 1;
    extra += risk;
  }
  const multiplier = Math.min(MAX_EXPOSURE_MULTIPLIER, 1 + extra);
  return {
    multiplier,
    severityBoost: unguarded.length >= 2 ? 2 : unguarded.length === 1 ? 1 : 0,
    ...(unguarded[0] === undefined
      ? {}
      : { cause: unguarded[0].sourceId, kind: unguarded[0].kind }),
  };
}

/** Tool-to-capability map used by the dispatcher's owner-exposure choke. */
export const OWNER_CAPABILITY_TOOLS: Readonly<Record<string, OwnerCapability>> =
  {
    bin_entry: 'bin_entry',
    spray_field: 'chemical_handling',
    harvest_field: 'heavy_machinery',
    manage_livestock: 'livestock_handling',
  };

let capabilityToolsValidated = false;

function assertCapabilityToolsRegistered(): void {
  if (capabilityToolsValidated) return;
  const installed = installedRegisteredToolNames();
  if (installed === undefined) return;
  for (const toolName of Object.keys(OWNER_CAPABILITY_TOOLS)) {
    if (!installed.has(toolName)) {
      throw new TypeError(`unregistered owner capability tool: ${toolName}`);
    }
  }
  capabilityToolsValidated = true;
}

/**
 * Single choke for recording a hazardous tool action. Tools call this rather
 * than writing the seam directly, so exposure attribution stays in one place.
 */
export function resolveOwnerExposure(
  state: FarmState,
  action: {
    readonly id: string;
    readonly kind: OwnerExposureKind;
    readonly guarded: boolean;
    readonly sourceId: string;
  },
  clock: SimClock,
): FarmState {
  assertCapabilityToolsRegistered();
  return appendOwnerExposure(state, action, clock);
}

/** Capability a tool needs, when one is published for it. */
export function requiredOwnerCapability(
  toolName: string,
): OwnerCapability | undefined {
  assertCapabilityToolsRegistered();
  return OWNER_CAPABILITY_TOOLS[toolName];
}
