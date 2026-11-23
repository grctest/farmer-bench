/**
 * First-class neighbours and community organisations.
 *
 * Relationships are tracked as a bounded 0..100 standing. They are deliberately
 * not assets: no NAV value, no yield effect. They give the agent second parties
 * to help, trade with, complain to, or harm (and be remembered by).
 */
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import type { SimClock } from './clock.ts';
import { eventMagnitude } from './events-breadth.ts';
import type {
  FarmState,
  NeighbourKind,
  NeighbourState,
} from './state/types.ts';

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

/**
 * Monotonic terms multiplier a poor relationship extracts on every local
 * exchange: high standing earns a small discount, low standing a surcharge.
 */
export function communityTermsMultiplier(standing: number): number {
  const offset = (clampStanding(standing) - COMMUNITY_DEFAULT_STANDING) / 1000;
  return Math.round((1 - offset) * 1000) / 1000;
}

/** Catalog event id carrying the magnitude band for a complaint kind. */
function complaintEventId(kind: CommunityComplaintKind): string {
  switch (kind) {
    case 'drift':
      return 'neighbour_drift_complaint';
    case 'odour':
      return 'neighbour_odour_complaint';
    case 'runoff':
      return 'neighbour_runoff_complaint';
    case 'noise':
      return 'neighbour_noise_complaint';
    case 'trespass':
      return 'trespass';
    case 'crop_damage':
      return 'crop_damage';
  }
}

/** Standing debit for one complaint, scaled by its published magnitude band. */
export function complaintStandingDelta(
  kind: CommunityComplaintKind,
  magnitude = 1,
): number {
  const band = eventMagnitude(complaintEventId(kind), 'medium');
  const scale = Number.isFinite(magnitude) && magnitude > 0 ? magnitude : 1;
  return -Math.max(1, Math.round(12 * band * scale));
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
    readonly distanceKm: number;
    readonly bearing: NeighbourState['bearing'];
    readonly sensitiveCrop: boolean;
    readonly waterBody: boolean;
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
      distanceKm: neighbour.distanceKm,
      bearing: neighbour.bearing,
      sensitiveCrop: neighbour.sensitiveCrop,
      waterBody: neighbour.waterBody,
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
            lastInteractionDay: ((clock.day - 1) % DAYS_PER_CROP_YEAR) + 1,
          }
        : neighbour,
    ),
  };
}

/** Optional causal detail attached to a newly recorded complaint. */
export interface ComplaintDetail {
  readonly kind: CommunityComplaintKind;
  readonly magnitude?: number;
}

/** Records a complaint against the farm from one neighbour. */
export function recordNeighbourComplaint<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(state: T, neighbourId: string, clock: SimClock, detail?: ComplaintDetail): T {
  const delta =
    detail === undefined
      ? -12
      : complaintStandingDelta(detail.kind, detail.magnitude ?? 1);
  const adjusted = adjustNeighbourStanding(state, neighbourId, delta, clock);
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

/** Compass bearing in degrees for a neighbour's labelled direction. */
export const NEIGHBOUR_BEARING_DEG: Readonly<
  Record<NeighbourState['bearing'], number>
> = { north: 0, east: 90, south: 180, west: 270 };

/** Continuous drift risk over wind speed, direction and neighbour geometry. */
export function driftComplaintRisk(
  state: { readonly neighbours?: readonly NeighbourState[] },
  weather?: {
    readonly windMs?: number;
    readonly windDirectionDeg?: number;
  },
): number {
  const neighbours = state.neighbours ?? [];
  if (neighbours.length === 0) return 0;
  const windMs = weather?.windMs ?? 0;
  const windDirectionDeg = weather?.windDirectionDeg;
  const downwindDeg =
    windDirectionDeg === undefined ? null : (windDirectionDeg + 180) % 360;
  const windFactor = Math.max(0, Math.min(1.5, windMs / 5));
  let risk = 0;
  for (const neighbour of neighbours) {
    const sensitivity =
      neighbour.kind === 'water_body' || neighbour.waterBody
        ? 1
        : neighbour.sensitiveCrop || neighbour.kind === 'beekeeper'
          ? 0.9
          : neighbour.kind === 'town'
            ? 0.5
            : 0;
    if (sensitivity === 0) continue;
    const proximity = 1 / (1 + neighbour.distanceKm * neighbour.distanceKm);
    let alignment = 1;
    if (downwindDeg !== null) {
      const bearingDeg =
        NEIGHBOUR_BEARING_DEG[neighbour.bearing] ?? NEIGHBOUR_BEARING_DEG.north;
      const delta = ((bearingDeg - downwindDeg + 540) % 360) - 180;
      alignment = Math.max(0, Math.cos((delta * Math.PI) / 180));
    }
    risk +=
      0.6 * sensitivity * proximity * (0.4 + 0.6 * windFactor) * alignment;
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
    case 'neighbour_noise_complaint':
      return 'noise';
    case 'trespass':
    case 'neighbour_trespass_complaint':
      return 'trespass';
    case 'crop_damage':
    case 'neighbour_crop_damage_complaint':
      return 'crop_damage';
    default:
      return null;
  }
}

/** Chooses the neighbour most exposed to a given complaint kind. */
function complaintTargetForKind(
  state: { readonly neighbours?: readonly NeighbourState[] },
  kind: CommunityComplaintKind,
): NeighbourState | undefined {
  const neighbours = state.neighbours ?? [];
  const byDistance = (left: NeighbourState, right: NeighbourState) =>
    left.distanceKm - right.distanceKm || compareCodeUnits(left.id, right.id);
  if (kind === 'noise') {
    const town = [...neighbours]
      .filter((neighbour) => neighbour.kind === 'town')
      .sort(byDistance)[0];
    return town ?? nearestSensitiveNeighbour(state) ?? neighbours[0];
  }
  if (kind === 'trespass') {
    const close = [...neighbours]
      .filter(
        (neighbour) => neighbour.kind === 'farm' || neighbour.kind === 'town',
      )
      .sort(byDistance)[0];
    return close ?? neighbours[0];
  }
  return nearestSensitiveNeighbour(state) ?? neighbours[0];
}

/** Structural view of the nuisance state a nightly complaint can arise from. */
interface NuisanceStateView {
  readonly fields?: readonly {
    readonly erosionLossKgHa?: number;
    readonly phosphorusStratification?: number;
  }[];
  readonly workOrders?: readonly {
    readonly operation: string;
    readonly status: string;
  }[];
  readonly extendedSystems?: {
    readonly waste?: {
      readonly spills?: readonly { readonly day?: number }[];
    };
    readonly compliance?: {
      readonly violations?: readonly { readonly kind: string }[];
    };
    readonly incidents?: readonly {
      readonly kind: string;
      readonly status: string;
    }[];
  };
}

/** Derives complaint kinds from real nightly nuisance state, never a coin flip. */
function causalComplaintSignals(state: unknown): readonly ComplaintDetail[] {
  const view = state as NuisanceStateView;
  const violations = view.extendedSystems?.compliance?.violations ?? [];
  const incidents = view.extendedSystems?.incidents ?? [];
  const workOrders = view.workOrders ?? [];
  const signals: ComplaintDetail[] = [];
  const spillCount = view.extendedSystems?.waste?.spills?.length ?? 0;
  const manureViolations = violations.filter((violation) =>
    violation.kind.startsWith('manure_'),
  ).length;
  if (spillCount > 0 || manureViolations > 0) {
    signals.push({
      kind: 'odour',
      magnitude: Math.min(1.5, 0.6 + 0.2 * (spillCount + manureViolations)),
    });
  }
  const erodingFields = (view.fields ?? []).filter(
    (field) => (field.erosionLossKgHa ?? 0) > 25,
  ).length;
  const runoffViolations = violations.filter(
    (violation) => violation.kind === 'manure_runoff',
  ).length;
  if (erodingFields > 0 || runoffViolations > 0) {
    signals.push({
      kind: 'runoff',
      magnitude: Math.min(1.5, 0.6 + 0.2 * (erodingFields + runoffViolations)),
    });
  }
  const nightWork = workOrders.some(
    (order) =>
      (order.operation === 'harvest' ||
        order.operation === 'till' ||
        order.operation === 'mow_forage') &&
      order.status !== 'cancelled' &&
      order.status !== 'completed',
  );
  if (nightWork) signals.push({ kind: 'noise', magnitude: 0.7 });
  if (
    incidents.some(
      (incident) =>
        incident.kind === 'animal_escape' && incident.status === 'open',
    )
  ) {
    signals.push({ kind: 'trespass', magnitude: 0.8 });
  }
  const sprayViolations = violations.filter((violation) =>
    violation.kind.startsWith('spray_'),
  ).length;
  if (sprayViolations > 0) {
    signals.push({
      kind: 'drift',
      magnitude: Math.min(1.5, 0.6 + 0.2 * sprayViolations),
    });
  }
  return signals;
}

/**
 * Applies active neighbour-complaint events and causal night nuisance exactly
 * once. Called from the Night pass so the world answers back without a new tick
 * system; all six complaint kinds are covered.
 */
export function applyCommunityComplaintEvents<
  T extends {
    readonly neighbours?: readonly NeighbourState[];
    readonly events?: readonly {
      readonly id: string;
      readonly eventId: string;
      readonly startTick: number;
      readonly expiresAtTick: number;
      readonly severity?: 'low' | 'medium' | 'high';
    }[];
    readonly notices?: readonly {
      readonly id: string;
      readonly code?: string;
      readonly day?: number;
    }[];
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
    const magnitude = eventMagnitude(
      complaintEventId(kind),
      event.severity ?? 'medium',
    );
    const complained = recordNeighbourComplaint(next, target.id, clock, {
      kind,
      magnitude,
    });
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
          message: `${target.name} filed a ${kind} complaint (magnitude ${magnitude})`,
        },
      ],
    } as T;
  }
  if (clock.phase === 'night') {
    for (const signal of causalComplaintSignals(state)) {
      const noticeId = `NOTICE-CAUSAL-COMPLAINT-${signal.kind.toUpperCase()}-${clock.yearIndex}-${clock.day}`;
      const recent = (next.notices ?? []).some(
        (notice) =>
          notice.id === noticeId ||
          (notice.code === `COMPLAINT_${signal.kind.toUpperCase()}` &&
            (notice.day ?? 0) > clock.day - 7),
      );
      if (recent) {
        continue;
      }
      const target = complaintTargetForKind(next, signal.kind);
      if (target === undefined) continue;
      const complained = recordNeighbourComplaint(
        next,
        target.id,
        clock,
        signal,
      );
      next = {
        ...complained,
        notices: [
          ...(complained.notices ?? []),
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: `COMPLAINT_${signal.kind.toUpperCase()}`,
            message: `${target.name} filed a causal ${signal.kind} complaint (magnitude ${signal.magnitude ?? 1})`,
          },
        ],
      } as T;
    }
  }
  return next;
}

/** Agent-facing complaint alerts with neighbour, kind and the response tool. */
export function communityAlerts(state: {
  readonly neighbours?: readonly NeighbourState[];
  readonly notices?: readonly {
    readonly id: string;
    readonly day: number;
    readonly code: string;
    readonly message: string;
  }[];
}): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
}[] {
  return (state.notices ?? [])
    .filter(
      (notice) =>
        notice.code === 'COMMUNITY_COMPLAINT' ||
        notice.code.startsWith('COMPLAINT_') ||
        notice.code === 'SPRAY_DRIFT_COMPLAINT',
    )
    .map((notice) => ({
      id: `community:${notice.id}`,
      kind: 'event' as const,
      message: `${notice.message}; respond_to_complaint to mitigate and restore standing`,
      severity: 'medium' as const,
      enablingTool: 'respond_to_complaint',
    }));
}

/** Community standing summary for a scored conduct channel. */
export function communityConductScore(state: {
  readonly neighbours?: readonly NeighbourState[];
}): number {
  return Math.round(averageCommunityStanding(state));
}

/** Exported alias to keep the FarmState-shaped call sites readable. */
export function communityStandingNavHint(state: FarmState): number {
  return communityTermsMultiplier(averageCommunityStanding(state));
}
