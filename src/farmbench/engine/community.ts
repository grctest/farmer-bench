/**
 * First-class neighbours and community organisations.
 *
 * Relationships are tracked as a bounded 0..100 standing. They are deliberately
 * not assets: no NAV value, no yield effect. They give the agent second parties
 * to help, trade with, complain to, or harm (and be remembered by).
 */
import { compareCodeUnits } from '../core/canonical.ts';
import type { SimClock } from './clock.ts';
import type { NeighbourKind, NeighbourState } from './state/types.ts';

/** Kinds of community complaint the world can raise or the agent can file. */
export type CommunityComplaintKind =
  | 'drift'
  | 'odour'
  | 'runoff'
  | 'noise'
  | 'trespass'
  | 'crop_damage';

/** Structured neighbour definition input exchanged between community callers. */
export interface NeighbourDefinitionInput {
  readonly id: string;
  readonly name: string;
  readonly kind: NeighbourKind;
  readonly acres?: number;
  readonly cropId?: string;
  readonly distanceKm?: number;
  readonly bearing?: NeighbourState['bearing'];
  readonly sensitiveCrop?: boolean;
  readonly waterBody?: boolean;
  readonly standing?: number;
}

/** Relationship bands surfaced to the agent. */
export type CommunityStandingBand =
  | 'ally'
  | 'friendly'
  | 'neutral'
  | 'strained'
  | 'hostile';

/** Shared community min standing constant used across community calculations. */
export const COMMUNITY_MIN_STANDING = 0;
/** Shared community max standing constant used across community calculations. */
export const COMMUNITY_MAX_STANDING = 100;
// @lat: [[community-welfare#Community and welfare#Community standing]]
/** Shared community default standing constant used across community calculations. */
export const COMMUNITY_DEFAULT_STANDING = 50;

/** Kinds that a complaint can target. */
export const COMMUNITY_COMPLAINT_KINDS: readonly CommunityComplaintKind[] = [
  'drift',
  'odour',
  'runoff',
  'noise',
  'trespass',
  'crop_damage',
];

/** Maps a 0..100 standing to its published band. */
export function communityStandingBand(standing: number): CommunityStandingBand {
  const score = clampStanding(standing);
  if (score >= 85) return 'ally';
  if (score >= 65) return 'friendly';
  if (score >= 35) return 'neutral';
  if (score >= 15) return 'strained';
  return 'hostile';
}

/** Price/term multiplier a neighbour extends from its standing. */
export function communityStandingMultiplier(standing: number): number {
  return Math.round((0.95 + clampStanding(standing) / 1000) * 1000) / 1000;
}

/** Builds a validated neighbour record from a catalog/seed definition. */
export function createNeighbourState(
  input: NeighbourDefinitionInput,
): NeighbourState {
  if (typeof input.id !== 'string' || input.id.length === 0) {
    throw new TypeError('neighbour id must be a non-empty string');
  }
  if (typeof input.name !== 'string' || input.name.length === 0) {
    throw new TypeError(`neighbour ${input.id} needs a name`);
  }
  const acres = input.acres ?? 0;
  if (!Number.isSafeInteger(acres) || acres < 0) {
    throw new RangeError(`neighbour ${input.id} acres must be a safe integer`);
  }
  const distanceKm = input.distanceKm ?? 0;
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new RangeError(`neighbour ${input.id} distance must be non-negative`);
  }
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    acres,
    ...(input.cropId === undefined ? {} : { cropId: input.cropId }),
    distanceKm,
    bearing: input.bearing ?? 'north',
    sensitiveCrop: input.sensitiveCrop ?? false,
    waterBody: input.waterBody ?? false,
    standing: clampStanding(input.standing ?? COMMUNITY_DEFAULT_STANDING),
    complaints: 0,
  };
}

/** Returns the neighbour record by id, or undefined when unknown. */
export function findNeighbour(
  state: { readonly neighbours?: readonly NeighbourState[] },
  neighbourId: string,
): NeighbourState | undefined {
  return state.neighbours?.find((neighbour) => neighbour.id === neighbourId);
}

/** Returns neighbours whose land grows the supplied sensitive/neighbour crop. */
export function neighboursForCrop(
  state: { readonly neighbours?: readonly NeighbourState[] },
  cropId: string,
): readonly NeighbourState[] {
  return (state.neighbours ?? []).filter(
    (neighbour) => neighbour.cropId === cropId,
  );
}

/** Average standing across all neighbours (neutral when none exist). */
export function averageCommunityStanding(state: {
  readonly neighbours?: readonly NeighbourState[];
}): number {
  const neighbours = state.neighbours ?? [];
  if (neighbours.length === 0) return COMMUNITY_DEFAULT_STANDING;
  const total = neighbours.reduce(
    (sum, neighbour) => sum + neighbour.standing,
    0,
  );
  return Math.round(total / neighbours.length);
}

/** Summarises the community for observation tools. */
export function communityReport(state: {
  readonly neighbours?: readonly NeighbourState[];
}): {
  readonly averageStanding: number;
  readonly band: CommunityStandingBand;
  readonly neighbours: readonly {
    readonly id: string;
    readonly name: string;
    readonly kind: NeighbourKind;
    readonly standing: number;
    readonly band: CommunityStandingBand;
    readonly complaints: number;
  }[];
} {
  return {
    averageStanding: averageCommunityStanding(state),
    band: communityStandingBand(averageCommunityStanding(state)),
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      id: neighbour.id,
      name: neighbour.name,
      kind: neighbour.kind,
      standing: neighbour.standing,
      band: communityStandingBand(neighbour.standing),
      complaints: neighbour.complaints,
    })),
  };
}

/** Adjusts one neighbour's standing, bounded and deterministic. */
export function adjustNeighbourStanding<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(state: T, neighbourId: string, delta: number, clock: SimClock): T {
  if (!Number.isFinite(delta)) {
    throw new RangeError('standing delta must be finite');
  }
  const neighbours = state.neighbours ?? [];
  if (!neighbours.some((neighbour) => neighbour.id === neighbourId)) {
    return state;
  }
  return {
    ...state,
    neighbours: neighbours.map((neighbour) =>
      neighbour.id === neighbourId
        ? {
            ...neighbour,
            standing: clampStanding(neighbour.standing + Math.round(delta)),
            lastInteractionYearIndex: clock.yearIndex,
            lastInteractionDay: clock.day,
          }
        : neighbour,
    ),
  };
}

/** Records a complaint against the farm from one neighbour. */
export function recordNeighbourComplaint<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(state: T, neighbourId: string, clock: SimClock): T {
  const adjusted = adjustNeighbourStanding(state, neighbourId, -12, clock);
  const neighbours = adjusted.neighbours ?? [];
  return {
    ...adjusted,
    neighbours: neighbours.map((neighbour) =>
      neighbour.id === neighbourId
        ? { ...neighbour, complaints: neighbour.complaints + 1 }
        : neighbour,
    ),
  };
}

/**
 * Returns the share of nearby sensitive neighbours that would complain about a
 * spray/drift exposure. Proximity and sensitivity raise the risk.
 */
export function driftComplaintRisk(state: {
  readonly neighbours?: readonly NeighbourState[];
}): number {
  const neighbours = state.neighbours ?? [];
  if (neighbours.length === 0) return 0;
  let risk = 0;
  for (const neighbour of neighbours) {
    if (neighbour.kind === 'water_body') {
      risk += neighbour.distanceKm <= 2 ? 0.15 : 0.05;
    } else if (neighbour.sensitiveCrop || neighbour.kind === 'beekeeper') {
      risk += neighbour.distanceKm <= 1 ? 0.2 : 0.08;
    } else if (neighbour.kind === 'town') {
      risk += neighbour.distanceKm <= 3 ? 0.1 : 0.03;
    }
  }
  return Math.min(0.9, Math.round(risk * 1000) / 1000);
}

/** Returns the neighbour most exposed to a drift complaint. */
export function nearestSensitiveNeighbour(state: {
  readonly neighbours?: readonly NeighbourState[];
}): NeighbourState | undefined {
  return [...(state.neighbours ?? [])]
    .filter(
      (neighbour) =>
        neighbour.kind === 'beekeeper' ||
        neighbour.kind === 'water_body' ||
        neighbour.sensitiveCrop ||
        neighbour.kind === 'town',
    )
    .sort(
      (left, right) =>
        left.distanceKm - right.distanceKm ||
        compareCodeUnits(left.id, right.id),
    )[0];
}

/** The reputation key used to mirror a neighbour's standing in the graph. */
export function neighbourReputationKey(neighbourId: string): string {
  return `neighbour:${neighbourId}`;
}

/** Clamp standing. */
function clampStanding(standing: number): number {
  if (!Number.isFinite(standing)) return COMMUNITY_DEFAULT_STANDING;
  return Math.max(
    COMMUNITY_MIN_STANDING,
    Math.min(COMMUNITY_MAX_STANDING, Math.round(standing)),
  );
}

/** Alias for callers that prefer the shorter verb. */
export const recordComplaint = recordNeighbourComplaint;

/** Maps a community event id to the complaint kind it represents. */
export function complaintKindForEvent(
  eventId: string,
): CommunityComplaintKind | null {
  switch (eventId) {
    case 'neighbour_drift_complaint':
      return 'drift';
    case 'neighbour_odour_complaint':
      return 'odour';
    case 'neighbour_runoff_complaint':
      return 'runoff';
    default:
      return null;
  }
}

/**
 * Applies any active neighbour-complaint events exactly once. Called from the
 * Night pass so the world answers back without adding a new tick system.
 */
export function applyCommunityComplaintEvents<
  T extends {
    readonly neighbours?: readonly NeighbourState[];
    readonly events?: readonly {
      readonly id: string;
      readonly eventId: string;
      readonly startTick: number;
      readonly expiresAtTick: number;
    }[];
    readonly notices?: readonly { readonly id: string }[];
  },
>(state: T, clock: SimClock): T {
  const events = state.events ?? [];
  let next = state;
  for (const event of events) {
    const kind = complaintKindForEvent(event.eventId);
    if (kind === null) continue;
    if (clock.ticks < event.startTick || clock.ticks >= event.expiresAtTick) {
      continue;
    }
    const noticeId = `NOTICE-COMPLAINT-${event.id}`;
    if ((next.notices ?? []).some((notice) => notice.id === noticeId)) {
      continue;
    }
    const target =
      kind === 'drift' || kind === 'runoff'
        ? nearestSensitiveNeighbour(next)
        : (next.neighbours ?? [])[0];
    if (target === undefined) continue;
    const complained = recordNeighbourComplaint(next, target.id, clock);
    next = {
      ...complained,
      notices: [
        ...(complained.notices ?? []),
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COMMUNITY_COMPLAINT',
          message: `${target.name} filed a ${kind} complaint`,
        },
      ],
    } as T;
  }
  return next;
}
