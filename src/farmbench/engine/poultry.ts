/**
 * Poultry lifecycle: incubation, pullet rearing, layer photoperiod and molt.
 *
 * The seam is per-herd and optional. Herds without `poultryCycle` keep the
 * existing head-count purchase and daily product-unit accrual unchanged.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { checkHousingCapacity, housingOccupancy } from './housing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  BROILER_LATE_SALE_AFTER_DAYS,
  HERD_HOUSING_CAPS,
} from './livestock-constants.ts';
import { SPECIES_GROWTH_CURVES, weightAtAgeKg } from './livestock-growth.ts';
import { certificateForHerd } from './livestock-movements.ts';
import type {
  FarmState,
  HerdState,
  PoultryBatchState,
  PoultryCycleState,
} from './state/types.ts';

// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
declare module './state/herd-state.ts' {
  interface PoultryBatchState {
    /** Added to the placement-derived age when the placement stamp is clamped. */
    readonly ageOffsetDays?: number | undefined;
  }
}

/** Published lifecycle durations in days. */
export const INCUBATION_DAYS = 21;
export const PULLET_REARING_DAYS = 126;
export const BROILER_GROWOUT_DAYS = 63;
export const MOLT_RECOVERY_DAYS = 45;

/** Provisional economics and capacity of one hatchery batch. */
export const HATCHING_EGG_COST_CENTS = 120;
export const HATCH_FERTILITY_RATE = 0.85;
export const DEFAULT_INCUBATOR_CAPACITY_EGGS = 500;
export const MAX_POULTRY_BATCHES = 12;
export const LAY_LIGHT_HOURS_MIN = 8;
export const LAY_LIGHT_HOURS_MAX = 18;
export const STIMULATORY_LIGHT_HOURS = 14;
export const LAY_LIGHT_BASE_HOURS = 12;
export const LAY_LIGHT_COST_CENTS_PER_CHANGE = 250;
export const LAY_LIGHT_CENTS_PER_HOUR_ABOVE_BASE = 50;
export const LAY_MOLT_RECOMMENDED_AGE_DAYS = 300;
export const MOLT_COST_CENTS = 2_500;
/** Per-head forced-molt charge; the flat floor keeps small flocks honest. */
export const MOLT_COST_CENTS_PER_HEAD = 15;
/**
 * Mature days a recovered molt restarts the layer age curve to, giving the
 * flock a fresh persistency peak (~0.95) instead of decaying from the
 * original placement stamp.
 */
export const MOLT_RESET_MATURE_DAYS = 100;
/**
 * Output dock for a layer flock that never opted into the registered poultry
 * program (no lighting, shell or lifecycle tracking). The registered seam is
 * therefore never economically dominated by the untracked fallback.
 */
export const UNREGISTERED_LAYER_YIELD_MULTIPLIER = 0.75;

/**
 * Wave 2a floor-egg band. Percentages are shares of the floor-egg accrual on a
 * 0..100 scale so they persist directly into the `...Pct` herd seam fields.
 */
export const FLOOR_EGG_GRACE_DAYS = 2;
export const FLOOR_EGG_MAX_AGE_DAYS = 21;
export const FLOOR_EGG_AGE_SCALE_DAYS = 14;
export const FLOOR_EGG_MAX_BROKEN_PCT = 60;
export const FLOOR_EGG_MAX_CONTAMINATION_PCT = 50;
export const WET_LITTER_ACCELERATION = 1.5;
export const WARM_WEATHER_ACCELERATION = 0.5;
export const BROODINESS_SATURATION_EGGS_PER_HEAD = 6;
export const BROODINESS_MAX_SUPPRESSION = 0.5;

/** Clamped, bounded degradation of floor eggs at one age/litter/temperature. */
export interface FloorEggDegradation {
  readonly brokenPct: number;
  readonly contaminationPct: number;
  /** Union share that is not premium-collectable (broken OR contaminated). */
  readonly lossPct: number;
}

/** Result of a poultry lifecycle action. */
export type PoultryResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        readonly batchesPlanned?: number;
        readonly batchesUpdated?: number;
        readonly expectedPlacementDays?: readonly number[];
        readonly notStartedLayingUntilDays?: readonly number[];
        readonly registered?: boolean;
      };
      readonly enablingTool?: string;
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: Readonly<Record<string, number>>;
      readonly enablingTool?: string;
    };

/** Posts a balanced cost to an expense account and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: 'livestock' | 'utilities' = 'livestock',
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId, direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Priced cost for one charged lay-lighting programme change. */
export function layerLightProgramCostCents(hours: number): number {
  if (!Number.isFinite(hours)) return 0;
  const overage = Math.max(0, hours - LAY_LIGHT_BASE_HOURS);
  return (
    LAY_LIGHT_COST_CENTS_PER_CHANGE +
    Math.ceil(overage) * LAY_LIGHT_CENTS_PER_HOUR_ABOVE_BASE
  );
}

/** Finds one herd by id. */
function herdById(state: FarmState, herdId: string): HerdState | undefined {
  return state.livestock.find((herd) => herd.id === herdId);
}

/** Replaces one herd while keeping all others. */
function withHerd(
  state: FarmState,
  herdId: string,
  herd: HerdState,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((item) =>
      item.id === herdId ? herd : item,
    ),
  };
}

/** Replaces one herd's poultry cycle seam. */
function withCycle(
  state: FarmState,
  herdId: string,
  cycle: PoultryCycleState,
): FarmState {
  const herd = herdById(state, herdId);
  if (herd === undefined) return state;
  return withHerd(state, herdId, { ...herd, poultryCycle: cycle });
}

/** Splits an absolute crop-day ordinal back into a persisted date stamp. */
function dateFromOrdinal(ordinal: number): {
  readonly yearIndex: number;
  readonly day: number;
} {
  const bounded = Math.max(1, Math.floor(ordinal));
  return {
    yearIndex: Math.floor((bounded - 1) / 365),
    day: ((bounded - 1) % 365) + 1,
  };
}

/** Day-of-year reached `offset` days after the supplied clock. */
function calendarDayAfter(
  clock: { readonly yearIndex: number; readonly day: number },
  offset: number,
): number {
  return dateFromOrdinal(clock.yearIndex * 365 + clock.day + offset).day;
}

/** Opts a layer or broiler herd into the lifecycle domain. */
export function registerPoultryCycle(
  state: FarmState,
  herdId: string,
): PoultryResult {
  const herd = herdById(state, herdId);
  if (herd === undefined) return { ok: false, state, code: 'UNKNOWN_HERD' };
  if (herd.speciesId !== 'layer' && herd.speciesId !== 'broiler') {
    return { ok: false, state, code: 'WRONG_SPECIES' };
  }
  if (herd.poultryCycle !== undefined) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  // A purchased flock is at point of lay, not freshly placed. Backdating the
  // seed placement by the rearing window keeps `layerAgeFactor` from zeroing
  // egg output for 126 days after the agent does the documented opt-in.
  const seededPlacement = dateFromOrdinal(
    state.clock.yearIndex * 365 + state.clock.day - PULLET_REARING_DAYS,
  );
  const seededBatch: PoultryBatchState | undefined =
    herd.speciesId === 'layer' && herd.head > 0
      ? {
          id: `BATCH-${herdId}-${state.clock.yearIndex}-${state.clock.day}-SEED`,
          kind: 'layers',
          phase: 'laying',
          eggsSet: herd.head,
          hatched: herd.head,
          birdCount: herd.head,
          setYearIndex: state.clock.yearIndex,
          setDay: state.clock.day,
          hatchYearIndex: state.clock.yearIndex,
          hatchDay: state.clock.day,
          placementYearIndex: seededPlacement.yearIndex,
          placementDay: seededPlacement.day,
          // The crop calendar starts at day 1, so a backdated seed on an
          // early-year clock clamps and would still read as a newborn
          // pullet. The offset carries the clamped rearing days forward.
          ageOffsetDays: Math.max(
            0,
            PULLET_REARING_DAYS -
              Math.min(
                PULLET_REARING_DAYS,
                state.clock.yearIndex * 365 + state.clock.day - 1,
              ),
          ),
          photoperiodHours: STIMULATORY_LIGHT_HOURS,
          shellQualityPct: 100,
        }
      : undefined;
  return {
    ok: true,
    state: withCycle(state, herdId, {
      batches: seededBatch === undefined ? [] : [seededBatch],
      incubatorCapacityEggs: DEFAULT_INCUBATOR_CAPACITY_EGGS,
      moltCount: 0,
    }),
    data: { id: herdId, costCents: 0, registered: true },
  };
}

export function poultryRegistration(herd: HerdState): {
  readonly registered: boolean;
  readonly enablingTool?: string;
  readonly action?: string;
} {
  return herd.poultryCycle === undefined
    ? {
        registered: false,
        enablingTool: 'manage_poultry',
        action: 'register',
      }
    : { registered: true };
}

/**
 * Seeds the poultry lifecycle on acquisition so a bought layer or broiler herd
 * enters photoperiod, age and molt mechanics without a separate registration
 * step. A restock of an already-registered layer adds the new point-of-lay
 * head to the active laying batch so the extra birds actually lay.
 */
export function ensurePoultryCycleForPurchase(
  state: FarmState,
  herdId: string,
  purchasedHead: number,
): FarmState {
  const herd = herdById(state, herdId);
  if (herd === undefined) return state;
  if (herd.speciesId !== 'layer' && herd.speciesId !== 'broiler') return state;
  if (herd.poultryCycle === undefined) {
    const registered = registerPoultryCycle(state, herdId);
    return registered.ok ? registered.state : state;
  }
  if (herd.speciesId !== 'layer' || purchasedHead <= 0) return state;
  const cycle = herd.poultryCycle;
  const layingIndex = cycle.batches.findIndex(
    (batch) => batch.phase === 'laying',
  );
  if (layingIndex < 0) return state;
  const batches = cycle.batches.map((batch, index) =>
    index === layingIndex
      ? { ...batch, birdCount: batch.birdCount + purchasedHead }
      : batch,
  );
  return withCycle(state, herdId, { ...cycle, batches });
}

/** A batch that still occupies the incubator/rearing pipeline. */
function isPipelineBatch(batch: PoultryBatchState): boolean {
  return batch.phase === 'incubating' || batch.phase === 'rearing';
}

/**
 * Folds terminal batches so the 12-record storage bound never becomes a
 * permanent incubator lock. `finish` batches are archived (their birds stay on
 * the herd head, the live authority), empty laying rows are dropped, and when
 * surviving laying cohorts would leave no room for new eggs they are merged
 * into the oldest cohort with the bird total preserved.
 */
function compactPoultryBatches(
  batches: readonly PoultryBatchState[],
  roomNeeded = 1,
): PoultryBatchState[] {
  const kept = batches.filter(
    (batch) =>
      batch.phase !== 'finish' &&
      !(batch.phase === 'laying' && batch.birdCount === 0),
  );
  const targetMax =
    MAX_POULTRY_BATCHES -
    Math.max(1, Math.min(MAX_POULTRY_BATCHES, roomNeeded));
  const laying = kept.filter((batch) => batch.phase === 'laying');
  if (kept.length <= targetMax || laying.length < 2) return kept;
  const ordinal = (batch: PoultryBatchState): number =>
    (batch.placementYearIndex ?? 0) * 365 + (batch.placementDay ?? 0);
  const oldest = laying.reduce((left, right) =>
    ordinal(right) < ordinal(left) ? right : left,
  );
  const moltOrdinal = (batch: PoultryBatchState): number =>
    batch.moltYearIndex === undefined || batch.moltDay === undefined
      ? -1
      : batch.moltYearIndex * 365 + batch.moltDay;
  const latestMolt = laying.reduce(
    (best, batch) => Math.max(best, moltOrdinal(batch)),
    -1,
  );
  const mergedMolt = latestMolt < 0 ? undefined : dateFromOrdinal(latestMolt);
  const merged: PoultryBatchState = {
    ...oldest,
    eggsSet: laying.reduce((sum, batch) => sum + batch.eggsSet, 0),
    hatched: Math.min(
      laying.reduce((sum, batch) => sum + batch.hatched, 0),
      laying.reduce((sum, batch) => sum + batch.eggsSet, 0),
    ),
    birdCount: laying.reduce((sum, batch) => sum + batch.birdCount, 0),
    photoperiodHours: Math.max(
      ...laying.map((batch) => batch.photoperiodHours ?? 12),
    ),
    shellQualityPct: Math.min(
      ...laying.map((batch) => batch.shellQualityPct ?? 96),
    ),
    ...(mergedMolt === undefined
      ? {}
      : { moltYearIndex: mergedMolt.yearIndex, moltDay: mergedMolt.day }),
  };
  const result: PoultryBatchState[] = [];
  let inserted = false;
  for (const batch of kept) {
    if (batch.phase !== 'laying') {
      result.push(batch);
    } else if (!inserted) {
      result.push(merged);
      inserted = true;
    }
  }
  return result;
}

/** Sets fertile eggs in the incubator, starting a dated batch. */
export function setIncubatorEggs(
  state: FarmState,
  herdId: string,
  eggs: number,
  clock: SimClock,
): PoultryResult {
  const herd = herdById(state, herdId);
  const cycle = herd?.poultryCycle;
  if (herd === undefined || cycle === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (herd.speciesId !== 'layer' && herd.speciesId !== 'broiler') {
    return { ok: false, state, code: 'WRONG_SPECIES' };
  }
  if (!Number.isFinite(eggs) || eggs < 1) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const totalEggs = Math.floor(eggs);
  const capacity = cycle.incubatorCapacityEggs;
  const maxEggs = capacity * MAX_POULTRY_BATCHES;
  const roomNeeded = Math.min(
    MAX_POULTRY_BATCHES,
    Math.max(1, Math.ceil(totalEggs / Math.max(1, capacity))),
  );
  const existing = compactPoultryBatches(cycle.batches, roomNeeded);
  // Only batches in the incubator/rearing pipeline consume incubator
  // capacity; finished and merged-away batches must not lock future sets.
  const pipeline = existing.filter(isPipelineBatch);
  if (totalEggs > maxEggs || pipeline.length >= MAX_POULTRY_BATCHES) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        capacityEggs: capacity,
        maxBatches: MAX_POULTRY_BATCHES,
        maxEggs,
        activeBatches: pipeline.length,
      },
    };
  }
  const plannedEggs: number[] = [];
  let remainingEggs = totalEggs;
  while (
    remainingEggs > 0 &&
    pipeline.length + plannedEggs.length < MAX_POULTRY_BATCHES &&
    existing.length + plannedEggs.length < MAX_POULTRY_BATCHES
  ) {
    const batchEggs = Math.min(capacity, remainingEggs);
    plannedEggs.push(batchEggs);
    remainingEggs -= batchEggs;
  }
  if (remainingEggs > 0) {
    // Never charge for eggs that no batch can hold.
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        capacityEggs: capacity,
        maxBatches: MAX_POULTRY_BATCHES,
        maxEggs,
        activeBatches: pipeline.length,
        unplannedEggs: remainingEggs,
      },
    };
  }
  const costCents = totalEggs * HATCHING_EGG_COST_CENTS;
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const batches: PoultryBatchState[] = plannedEggs.map((batchEggs, index) => ({
    id: `BATCH-${herdId}-${clock.yearIndex}-${clock.day}-${existing.length + index}`,
    kind: herd.speciesId === 'broiler' ? 'broilers' : 'layers',
    phase: 'incubating',
    eggsSet: batchEggs,
    hatched: 0,
    birdCount: 0,
    setYearIndex: clock.yearIndex,
    setDay: clock.day,
  }));
  const paid = pay(state, clock, costCents, `Hatching eggs set: ${herdId}`);
  return {
    ok: true,
    state: withCycle(paid, herdId, {
      ...cycle,
      batches: [...existing, ...batches],
    }),
    data: {
      id: batches[0]?.id ?? '',
      costCents,
      batchesPlanned: batches.length,
      // The incubation clock: this is the hatch day, not the day the birds
      // enter housing or begin to lay.
      expectedPlacementDays: batches.map(() =>
        calendarDayAfter(clock, INCUBATION_DAYS),
      ),
      // A hatched chick must be placed and then rear for the full pullet
      // window before it contributes eggs.
      notStartedLayingUntilDays: batches.map(() =>
        calendarDayAfter(clock, INCUBATION_DAYS + PULLET_REARING_DAYS),
      ),
    },
  };
}

/** Hatch roll: fertility x temperature stability x contamination. */
export function advanceHatcheryNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  let next = state;
  for (const herd of state.livestock) {
    const cycle = herd.poultryCycle;
    if (cycle === undefined) continue;
    let changed = false;
    const batches = cycle.batches.map((batch) => {
      if (batch.phase !== 'incubating') return batch;
      const setOrdinal = (batch.setYearIndex ?? 0) * 365 + (batch.setDay ?? 0);
      if (clock.yearIndex * 365 + clock.day - setOrdinal < INCUBATION_DAYS) {
        return batch;
      }
      changed = true;
      const fertility = uniform(
        seed,
        'hatchery',
        clock.day,
        `fertility:${batch.id}`,
        0,
      );
      const contamination = bernoulli(
        0.08,
        seed,
        'hatchery',
        clock.day,
        `contamination:${batch.id}`,
        0,
      );
      const rate =
        HATCH_FERTILITY_RATE *
        (0.85 + fertility * 0.3) *
        (contamination ? 0.6 : 1);
      const hatched = Math.floor(batch.eggsSet * Math.min(1, rate));
      return {
        ...batch,
        phase: hatched > 0 ? ('rearing' as const) : ('finish' as const),
        hatched,
        hatchYearIndex: clock.yearIndex,
        hatchDay: clock.day,
      };
    });
    if (!changed) continue;
    next = withCycle(next, herd.id, { ...cycle, batches });
    const hatched = batches.filter((batch) => batch.phase === 'rearing');
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-HATCH-${herd.id}-${clock.yearIndex}-${clock.day}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'HATCH_COMPLETE',
          message: `${hatched.length} poultry batch(es) hatched on ${herd.id}`,
        },
      ],
    };
  }
  return next;
}

/** Places hatched chicks into housing, raising the herd's live head count. */
export function placeChicks(
  state: FarmState,
  herdId: string,
  batchId: string,
  clock: SimClock,
): PoultryResult {
  const herd = herdById(state, herdId);
  const cycle = herd?.poultryCycle;
  if (herd === undefined || cycle === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  const index = cycle.batches.findIndex((batch) => batch.id === batchId);
  const batch = cycle.batches[index];
  if (batch === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (batch.phase !== 'rearing' || batch.hatched < 1) {
    return { ok: false, state, code: 'NOT_READY' };
  }
  if (batch.birdCount > 0)
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const cap = HERD_HOUSING_CAPS[herd.speciesId] ?? 0;
  const housing = state.housings?.find((item) => item.id === herd.housingId);
  const noCoop = housing === undefined;
  const housingHint = noCoop ? { enablingTool: 'create_housing' } : {};
  // The species cap is a published head ceiling, not a housing-only check:
  // an assigned barn cannot raise it.
  if (herd.head + batch.hatched > cap) {
    return {
      ok: false,
      state,
      code: 'HOUSING_FULL',
      data: {
        speciesCap: cap,
        currentHead: herd.head,
        requested: batch.hatched,
      },
      ...housingHint,
    };
  }
  if (housing !== undefined) {
    const assigned =
      housingOccupancy(state.housings ?? [], state.livestock).get(housing.id) ??
      0;
    const capacity = checkHousingCapacity(housing, assigned, batch.hatched);
    if (!capacity.ok) {
      return { ok: false, state, code: capacity.code };
    }
  }
  const batches = [...cycle.batches];
  batches[index] = {
    ...batch,
    birdCount: batch.hatched,
    placementYearIndex: clock.yearIndex,
    placementDay: clock.day,
    shellQualityPct: 96,
  };
  // A placement adds a cohort; it never resets the age or weight of birds
  // already on the herd. The aggregate stays a head-weighted mean of the
  // existing herd and the day-zero chicks, and the age clock keeps the oldest
  // cohort the Night pass already derives.
  const placedHead = herd.head + batch.hatched;
  const existingWeightKg =
    herd.avgWeightKg ?? weightAtAgeKg(herd.speciesId, herd.daysSinceBirth ?? 0);
  // The hatchery egg cost was posted to the `livestock` asset account when the
  // eggs were set; capitalise the same cost into the herd that receives the
  // chicks so NAV (which sums `herd.valueCents`) is not left short.
  const placed = {
    ...herd,
    head: placedHead,
    // Persist the placed chick cohort so the brooder/cold-wet blocks see a
    // real young head count instead of falling back to zero.
    newbornHead: (herd.newbornHead ?? 0) + batch.hatched,
    valueCents:
      (herd.valueCents ?? 0) + batch.eggsSet * HATCHING_EGG_COST_CENTS,
    poultryCycle: { ...cycle, batches },
    ...(herd.speciesId === 'broiler'
      ? {
          // An emptied flock starts a fresh batch: the previous age, weight and
          // observed feed-conversion accumulation must not leak into day-zero
          // chicks. With live birds still present, keep the oldest cohort age
          // and head-weight the new chicks into the aggregate weight.
          daysSinceBirth:
            herd.head === 0 ? 0 : Math.max(herd.daysSinceBirth ?? 0, 0),
          avgWeightKg:
            herd.head === 0
              ? weightAtAgeKg(herd.speciesId, 0)
              : (Math.max(0, existingWeightKg) * herd.head +
                  weightAtAgeKg(herd.speciesId, 0) * batch.hatched) /
                Math.max(1, placedHead),
          ...(herd.head === 0 ? { batchFeedKg: 0, batchGainKg: 0 } : {}),
        }
      : {}),
  };
  return {
    ok: true,
    state: withHerd(state, herdId, placed),
    data: { id: batchId, costCents: 0 },
    ...housingHint,
  };
}

/**
 * Sets the lighting program for laying/rearing flocks. With `batchId` only
 * that batch is stamped; without it every eligible batch is stamped so a
 * multi-batch herd cannot leave later cohorts on the 12-hour default.
 */
export function setLayerLightProgram(
  state: FarmState,
  herdId: string,
  hours: number,
  clock: SimClock,
  batchId?: string,
): PoultryResult {
  const herd = herdById(state, herdId);
  const cycle = herd?.poultryCycle;
  if (herd === undefined || cycle === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (
    !Number.isFinite(hours) ||
    !Number.isInteger(hours) ||
    hours < LAY_LIGHT_HOURS_MIN ||
    hours > LAY_LIGHT_HOURS_MAX
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const eligible = (batch: PoultryBatchState): boolean =>
    batch.phase === 'laying' || batch.phase === 'rearing';
  const targets =
    batchId === undefined
      ? cycle.batches.filter(eligible)
      : cycle.batches.filter((batch) => batch.id === batchId);
  if (targets.length === 0) {
    return {
      ok: false,
      state,
      code: batchId === undefined ? 'NOT_READY' : 'UNKNOWN_BATCH',
    };
  }
  if (batchId !== undefined && !eligible(targets[0] as PoultryBatchState)) {
    return { ok: false, state, code: 'NOT_READY' };
  }
  const changed = targets.filter(
    (batch) => (batch.photoperiodHours ?? 12) !== hours,
  );
  const costCents = changed.length * layerLightProgramCostCents(hours);
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const targetIds = new Set(targets.map((batch) => batch.id));
  const batches = cycle.batches.map((batch) =>
    targetIds.has(batch.id) ? { ...batch, photoperiodHours: hours } : batch,
  );
  const paid = pay(
    state,
    clock,
    costCents,
    `Layer light programme: ${herdId} (${hours}h)`,
    'utilities',
  );
  return {
    ok: true,
    state: withCycle(paid, herdId, { ...cycle, batches }),
    data: {
      id: targets[0]?.id ?? '',
      costCents,
      batchesUpdated: changed.length,
    },
  };
}

/**
 * Starts a paid forced molt on active laying flocks. A molting batch is
 * refused until its 45-day recovery clears, and with several eligible
 * batches the caller must choose one by `batchId` because the molt is
 * charged per batch; `moltCount` moves only for batches actually stamped.
 */
export function startForcedMolt(
  state: FarmState,
  herdId: string,
  clock: SimClock,
  batchId?: string,
): PoultryResult {
  const herd = herdById(state, herdId);
  const cycle = herd?.poultryCycle;
  if (herd === undefined || cycle === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  const eligible = cycle.batches.filter(
    (batch) => batch.phase === 'laying' && batch.moltDay === undefined,
  );
  if (batchId === undefined && eligible.length === 0) {
    return { ok: false, state, code: 'NOT_READY' };
  }
  let target: PoultryBatchState | undefined;
  if (batchId === undefined) {
    if (eligible.length > 1)
      return { ok: false, state, code: 'BATCH_REQUIRED' };
    target = eligible[0];
  } else {
    target = cycle.batches.find((batch) => batch.id === batchId);
    if (target === undefined)
      return { ok: false, state, code: 'UNKNOWN_BATCH' };
    if (target.phase !== 'laying')
      return { ok: false, state, code: 'NOT_READY' };
    if (target.moltDay !== undefined) {
      return { ok: false, state, code: 'ALREADY_MOLTING' };
    }
  }
  if (target === undefined) return { ok: false, state, code: 'NOT_READY' };
  const moltCostCents = Math.max(
    MOLT_COST_CENTS,
    Math.max(0, Math.floor(target.birdCount)) * MOLT_COST_CENTS_PER_HEAD,
  );
  if (state.finance.cashCents < moltCostCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const stamped: PoultryBatchState = {
    ...target,
    moltYearIndex: clock.yearIndex,
    moltDay: clock.day,
    shellQualityPct: Math.max(60, (target.shellQualityPct ?? 96) - 6),
  };
  const batches = cycle.batches.map((batch) =>
    batch.id === stamped.id ? stamped : batch,
  );
  const paid = pay(state, clock, moltCostCents, `Forced molt: ${herdId}`);
  return {
    ok: true,
    state: withCycle(paid, herdId, {
      ...cycle,
      batches,
      moltCount: cycle.moltCount + 1,
    }),
    data: { id: stamped.id, costCents: moltCostCents, batchesUpdated: 1 },
  };
}

/**
 * Light, shell and age multiplier for one laying batch. Molt suppression is
 * applied by `layerProductionFactor`, which caps an active molt at 0.15.
 */
export function layerLayMultiplier(
  batch: PoultryBatchState,
  clock?: { readonly yearIndex: number; readonly day: number },
): number {
  if (batch.phase !== 'laying') return 0;
  const light = batch.photoperiodHours ?? 12;
  const lightFactor = Math.max(
    0,
    Math.min(1, (light - 10) / (STIMULATORY_LIGHT_HOURS - 10)),
  );
  const age = layerAgeFactor(batch, clock);
  const shellFactor = Math.max(
    0,
    Math.min(1, (batch.shellQualityPct ?? 96) / 100),
  );
  return (
    Math.round(
      Math.max(0, Math.min(1, lightFactor * shellFactor * age)) * 1000,
    ) / 1000
  );
}

/**
 * Age in days since placement for one batch, or null when the clock or the
 * placement stamp is missing. Exposed so read surfaces can publish the same
 * clock-derived age the nightly multiplier uses.
 */
export function layerBatchAgeDays(
  batch: PoultryBatchState,
  clock?: { readonly yearIndex: number; readonly day: number },
): number | null {
  if (
    clock === undefined ||
    batch.placementYearIndex === undefined ||
    batch.placementDay === undefined
  ) {
    return null;
  }
  const placement = batch.placementYearIndex * 365 + batch.placementDay;
  return (
    Math.max(0, clock.yearIndex * 365 + clock.day - placement) +
    Math.max(0, batch.ageOffsetDays ?? 0)
  );
}

/**
 * Age factor on the published layer curve: production ramps after onset of
 * lay and tapers late in the cycle. Derived from the batch placement stamp
 * and the live clock; batches without either use the mature baseline.
 */
export function layerAgeFactor(
  batch: PoultryBatchState,
  clock?: { readonly yearIndex: number; readonly day: number },
): number {
  const ageDays = layerBatchAgeDays(batch, clock);
  if (ageDays === null) return 1;
  if (ageDays < PULLET_REARING_DAYS) return 0;
  const matureDays = ageDays - PULLET_REARING_DAYS;
  return matureDays <= 150
    ? Math.min(1, 0.85 + matureDays / 1000)
    : Math.max(0.6, 1 - (matureDays - 150) / 900);
}

/** Smooths one laying batch's shell quality toward a health/feed target. */
export function nextLayerShellQualityPct(
  currentPct: number,
  healthPct: number,
  feedSufficiency: number,
): number {
  const health = Math.max(0, Math.min(100, healthPct));
  const feed = Math.max(0, Math.min(1, feedSufficiency));
  // Healthy, well-fed hens hold 100 (65 + 25 + 10); a flock that bottoms out
  // on health still falls to 75 even on full feed, so the <80 B-grade band is
  // reachable inside one season without a forced molt.
  const target = Math.max(60, Math.min(100, 65 + 0.25 * health + 10 * feed));
  const current = Math.max(60, Math.min(100, currentPct));
  return Math.round((0.9 * current + 0.1 * target) * 10) / 10;
}

/** Active laying batch and its per-head production factor for the daily tick. */
export function layerProductionFactor(
  herd: HerdState,
  clock?: { readonly yearIndex: number; readonly day: number },
): {
  readonly layingHead: number;
  readonly multiplier: number;
} {
  const laying = (herd.poultryCycle?.batches ?? []).filter(
    (candidate) => candidate.phase === 'laying',
  );
  if (laying.length === 0) return { layingHead: 0, multiplier: 0 };
  const totalBirds = laying.reduce(
    (sum, batch) => sum + Math.max(0, batch.birdCount),
    0,
  );
  // One cap on live head: extra batch rows cannot manufacture birds.
  const layingHead = Math.min(Math.max(0, herd.head), totalBirds);
  if (layingHead === 0) return { layingHead: 0, multiplier: 0 };
  const weighted = laying.reduce(
    (sum, batch) =>
      sum +
      Math.max(0, batch.birdCount) *
        (batch.moltDay !== undefined ? 0.15 : layerLayMultiplier(batch, clock)),
    0,
  );
  const multiplier =
    Math.round((weighted / Math.max(1, totalBirds)) * 1000) / 1000;
  return { layingHead, multiplier };
}

/** Clamps a floor-egg percentage onto the 0..max band with millesimal precision. */
function clampFloorEggPct(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(max, value)) * 1000) / 1000;
}

// @lat: [[livestock-systems#Livestock systems#Species-specific husbandry#Egg grading, cold chain and guardian-dog readiness#Floor eggs and broodiness]]
/**
 * Pure floor-egg degradation for one age/litter/temperature observation: a short
 * grace period keeps fresh eggs premium; wet litter and warmth accelerate aging.
 * `lossPct` is the union of broken and contaminated units so a unit is never
 * subtracted twice. Reports loss only: credits no inventory, posts no ledger entry.
 */
export function floorEggDegradationFor(
  ageDays: number,
  litterPct: number,
  temperatureC: number,
): FloorEggDegradation {
  const age = Number.isFinite(ageDays)
    ? Math.max(0, Math.min(FLOOR_EGG_MAX_AGE_DAYS, ageDays))
    : 0;
  const wet = Number.isFinite(litterPct)
    ? Math.max(0, Math.min(100, litterPct)) / 100
    : 0;
  const temp = Number.isFinite(temperatureC)
    ? Math.max(0, Math.min(40, temperatureC))
    : 20;
  const aged = Math.max(0, age - FLOOR_EGG_GRACE_DAYS);
  const warm =
    WARM_WEATHER_ACCELERATION * Math.max(0, Math.min(1, (temp - 15) / 25));
  const effectiveAge = aged * (1 + wet * WET_LITTER_ACCELERATION) * (1 + warm);
  const maturity = Math.max(
    0,
    Math.min(1, effectiveAge / FLOOR_EGG_AGE_SCALE_DAYS),
  );
  const brokenPct = clampFloorEggPct(
    maturity * FLOOR_EGG_MAX_BROKEN_PCT * (0.5 + 0.5 * wet),
    FLOOR_EGG_MAX_BROKEN_PCT,
  );
  const contaminationPct = clampFloorEggPct(
    maturity * FLOOR_EGG_MAX_CONTAMINATION_PCT * (0.4 + 0.6 * wet),
    FLOOR_EGG_MAX_CONTAMINATION_PCT,
  );
  const lossPct = clampFloorEggPct(
    100 - ((100 - brokenPct) * (100 - contaminationPct)) / 100,
    100,
  );
  return { brokenPct, contaminationPct, lossPct };
}

/**
 * Pure laying multiplier for hens sitting on uncollected eggs. More eggs left
 * per head drives a stronger, bounded broodiness debit below 1; no eggs or no
 * hens is neutral so legacy flocks are unchanged.
 */
export function broodinessSuppressionFor(
  uncollectedUnits: number,
  head: number,
): number {
  const units = Number.isFinite(uncollectedUnits)
    ? Math.max(0, uncollectedUnits)
    : 0;
  const birds = Number.isFinite(head) ? Math.max(0, Math.floor(head)) : 0;
  if (units <= 0 || birds <= 0) return 1;
  const perHead = units / birds;
  const share = Math.max(
    0,
    Math.min(1, perHead / BROODINESS_SATURATION_EGGS_PER_HEAD),
  );
  const multiplier = 1 - BROODINESS_MAX_SUPPRESSION * share;
  return Math.max(
    1 - BROODINESS_MAX_SUPPRESSION,
    Math.round(multiplier * 1000) / 1000,
  );
}

/**
 * Integer premium eggs collectable from an accrual after a breakage/loss share.
 * Never exceeds the accrual and never rounds up: discarded units remain an
 * explicit `accruedUnits - collectable` difference for the caller to charge.
 */
export function collectableEggUnits(
  accruedUnits: number,
  brokenPct: number,
): number {
  const units = Number.isFinite(accruedUnits)
    ? Math.max(0, Math.floor(accruedUnits))
    : 0;
  if (units === 0) return 0;
  const pct = clampFloorEggPct(brokenPct, 100);
  const collectable = Math.floor(units * (1 - pct / 100));
  return Math.max(0, Math.min(units, collectable));
}

/** Night pass: rearing transitions, photoperiod effects and molt recovery. */
export function advanceLayerProgramNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  for (const herd of state.livestock) {
    const cycle = herd.poultryCycle;
    if (cycle === undefined) continue;
    let changed = false;
    const batches = cycle.batches.map((batch) => {
      if (batch.phase === 'finish') return batch;
      const placement =
        (batch.placementYearIndex ?? 0) * 365 + (batch.placementDay ?? 0);
      const age = clock.yearIndex * 365 + clock.day - placement;
      if (batch.phase === 'rearing') {
        if (batch.placementDay === undefined) return batch;
        const growDays =
          batch.kind === 'layers' ? PULLET_REARING_DAYS : BROILER_GROWOUT_DAYS;
        if (age >= growDays) {
          changed = true;
          return {
            ...batch,
            phase:
              batch.kind === 'layers'
                ? ('laying' as const)
                : ('finish' as const),
          };
        }
        return batch;
      }
      if (batch.phase !== 'laying') return batch;
      const moltOrdinal =
        batch.moltYearIndex === undefined || batch.moltDay === undefined
          ? undefined
          : batch.moltYearIndex * 365 + batch.moltDay;
      if (
        moltOrdinal !== undefined &&
        clock.yearIndex * 365 + clock.day - moltOrdinal >= MOLT_RECOVERY_DAYS
      ) {
        changed = true;
        // A completed molt restarts the pullet age curve so the advertised
        // second lay cycle is real. Never push a younger flock back down it.
        const nowOrdinal = clock.yearIndex * 365 + clock.day;
        const currentAge =
          layerBatchAgeDays(batch, clock) ?? PULLET_REARING_DAYS;
        const currentMature = Math.max(0, currentAge - PULLET_REARING_DAYS);
        const resetMature = Math.min(currentMature, MOLT_RESET_MATURE_DAYS);
        const targetAgeDays = PULLET_REARING_DAYS + resetMature;
        const resetPlacement = dateFromOrdinal(nowOrdinal - targetAgeDays);
        const ageOffsetDays = Math.max(
          0,
          targetAgeDays - Math.min(targetAgeDays, Math.max(0, nowOrdinal - 1)),
        );
        const nextBatch = {
          ...batch,
          shellQualityPct: Math.min(100, (batch.shellQualityPct ?? 96) + 4),
          placementYearIndex: resetPlacement.yearIndex,
          placementDay: resetPlacement.day,
          ageOffsetDays,
        } as PoultryBatchState & { moltDay?: number; moltYearIndex?: number };
        delete nextBatch.moltDay;
        delete nextBatch.moltYearIndex;
        return nextBatch;
      }
      return batch;
    });
    if (changed) next = withCycle(next, herd.id, { ...cycle, batches });
    // The night pass keeps the herd age aligned with the oldest placed broiler
    // cohort. Placement stamps day zero; subsequent nights advance the clock
    // from the persisted placement date so age-keyed mechanics stay live even
    // when no phase transition occurred tonight.
    if (herd.speciesId === 'broiler') {
      const ages = batches
        .filter((batch) => batch.kind === 'broilers' && batch.birdCount > 0)
        .flatMap((batch) =>
          batch.placementDay === undefined
            ? []
            : [
                Math.max(
                  0,
                  clock.yearIndex * 365 +
                    clock.day -
                    ((batch.placementYearIndex ?? 0) * 365 +
                      batch.placementDay),
                ),
              ],
        );
      const ageStamp = ages.length === 0 ? undefined : Math.max(...ages);
      if (ageStamp !== undefined && ageStamp !== herd.daysSinceBirth) {
        const current = next.livestock.find((item) => item.id === herd.id);
        if (current !== undefined) {
          next = withHerd(next, herd.id, {
            ...current,
            daysSinceBirth: ageStamp,
          });
        }
      }
    }
  }
  return next;
}

/** Due work and hatch results for the agent. */
export function poultryAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool?: string;
  }[] = [];
  for (const herd of state.livestock) {
    if (
      (herd.speciesId === 'layer' || herd.speciesId === 'broiler') &&
      certificateForHerd(
        herd,
        state.clock.yearIndex * 365 + state.clock.day,
      ) === null
    ) {
      alerts.push({
        id: `poultry:certificate:${herd.id}`,
        kind: 'event',
        message: `${herd.id} has movements on file but no movement certificate: issue one with manage_livestock action:movement before any egg, bird or carcass sale`,
        severity: 'medium',
        enablingTool: 'manage_livestock action=movement',
      });
    }
    if (
      herd.poultryCycle !== undefined &&
      !state.housings?.some((item) => item.id === herd.housingId)
    ) {
      alerts.push({
        id: `poultry:housing:${herd.id}`,
        kind: 'event',
        message: `${herd.id} has no coop: call create_housing to unlock housing capacity`,
        severity: 'low',
        enablingTool: 'create_housing',
      });
    }
    // Planning hint: one incubator batch is capped well below a full broiler
    // grow-out, so a full house needs several batches from one egg set.
    // Derived from the published cap and fertility, not a new constant.
    if (herd.speciesId === 'broiler' && herd.poultryCycle !== undefined) {
      const broilerCap = HERD_HOUSING_CAPS['broiler'] ?? 0;
      const batchesNeeded = Math.ceil(
        broilerCap / (DEFAULT_INCUBATOR_CAPACITY_EGGS * HATCH_FERTILITY_RATE),
      );
      alerts.push({
        id: `poultry:eggs_per_batch:${herd.id}`,
        kind: 'event',
        message: `${herd.id}: a 2,500-bird broiler grow-out needs ${batchesNeeded} incubator batches; one manage_poultry action:set_eggs call with the full egg count plans them all`,
        severity: 'low',
        enablingTool: 'manage_poultry',
      });
    }
    if (
      herd.speciesId === 'broiler' &&
      (herd.daysSinceBirth ?? 0) >
        BROILER_GROWOUT_DAYS + BROILER_LATE_SALE_AFTER_DAYS
    ) {
      alerts.push({
        id: `poultry:late-sale:${herd.id}`,
        kind: 'event',
        message: `${herd.id} is ${herd.daysSinceBirth ?? 0} days old, past the ${BROILER_GROWOUT_DAYS + BROILER_LATE_SALE_AFTER_DAYS}-day broiler sale window: a late sale takes a feed-waste haircut; send_to_processing the flock`,
        severity: 'high',
        enablingTool: 'send_to_processing',
      });
    }
    for (const batch of herd.poultryCycle?.batches ?? []) {
      const setOrdinal = (batch.setYearIndex ?? 0) * 365 + (batch.setDay ?? 0);
      const now = state.clock.yearIndex * 365 + state.clock.day;
      if (
        batch.phase === 'rearing' &&
        batch.hatched > 0 &&
        batch.birdCount === 0
      ) {
        alerts.push({
          id: `poultry:place:${batch.id}`,
          kind: 'event',
          message: `Chicks from ${batch.id} need placement (manage_poultry action:place)`,
          severity: 'high',
        });
      } else if (
        batch.phase === 'incubating' &&
        now - setOrdinal >= INCUBATION_DAYS
      ) {
        alerts.push({
          id: `poultry:hatch:${batch.id}`,
          kind: 'event',
          message: `Incubator batch ${batch.id} is due to hatch`,
          severity: 'medium',
        });
      } else if (batch.phase === 'laying') {
        if (batch.moltDay !== undefined) {
          alerts.push({
            id: `poultry:molt:${batch.id}`,
            kind: 'event',
            message: `${herd.id} is in forced molt; egg output is suppressed until recovery`,
            severity: 'medium',
          });
        }
        if ((batch.shellQualityPct ?? 96) < 80) {
          alerts.push({
            id: `poultry:shell:${batch.id}`,
            kind: 'event',
            message: `${herd.id} shell quality is ${batch.shellQualityPct ?? 96}%: eggs grade below top price`,
            severity: 'medium',
          });
        }
        if ((batch.photoperiodHours ?? 12) < STIMULATORY_LIGHT_HOURS) {
          alerts.push({
            id: `poultry:light:${batch.id}`,
            kind: 'event',
            message: `${herd.id} light is below ${STIMULATORY_LIGHT_HOURS}h: raise photoperiod to lift lay rate`,
            severity: 'low',
          });
        }
      }
    }
  }
  return alerts;
}

export function poultryFlockObservation(
  herd: HerdState,
  clock?: { readonly yearIndex: number; readonly day: number },
): {
  readonly registered: boolean;
  readonly photoperiodHours: number;
  readonly daysToMolt: number | null;
  readonly moltRecoveryRemaining: number;
  readonly enablingAction: string;
} {
  const batches = herd.poultryCycle?.batches ?? [];
  const laying = batches.find((batch) => batch.phase === 'laying');
  const active = laying ?? batches.find((batch) => batch.phase === 'rearing');
  const photoperiodHours = active?.photoperiodHours ?? 12;
  const now =
    clock === undefined ? undefined : clock.yearIndex * 365 + clock.day;
  const moltOrdinal =
    laying?.moltYearIndex === undefined || laying?.moltDay === undefined
      ? undefined
      : laying.moltYearIndex * 365 + laying.moltDay;
  const moltRecoveryRemaining =
    moltOrdinal === undefined || now === undefined
      ? 0
      : Math.max(0, MOLT_RECOVERY_DAYS - (now - moltOrdinal));
  const daysToMolt =
    laying !== undefined
      ? laying.moltDay !== undefined
        ? null
        : (() => {
            const age = layerBatchAgeDays(laying, clock);
            return age === null
              ? null
              : Math.max(0, LAY_MOLT_RECOMMENDED_AGE_DAYS - age);
          })()
      : (() => {
          const age =
            active === undefined ? null : layerBatchAgeDays(active, clock);
          return age === null
            ? null
            : Math.max(
                0,
                (active?.kind === 'layers'
                  ? PULLET_REARING_DAYS
                  : BROILER_GROWOUT_DAYS) - age,
              );
        })();
  const enablingAction =
    herd.poultryCycle === undefined
      ? 'manage_poultry action=register'
      : photoperiodHours < STIMULATORY_LIGHT_HOURS
        ? 'manage_poultry action=light'
        : laying !== undefined &&
            laying.moltDay === undefined &&
            daysToMolt === 0
          ? 'manage_poultry action=molt'
          : 'manage_poultry action=status';
  return {
    registered: herd.poultryCycle !== undefined,
    photoperiodHours,
    daysToMolt,
    moltRecoveryRemaining,
    enablingAction,
  };
}

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Time and foundation]]
export function poultryNextActions(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly action?: string;
}[] {
  const actions: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
    action?: string;
  }[] = [];
  const eggsInStore = state.inventory.some(
    (lot) => lot.productId === 'eggs' && lot.quantity > 0,
  );
  for (const herd of state.livestock) {
    if (herd.speciesId !== 'layer' && herd.speciesId !== 'broiler') continue;
    if (
      certificateForHerd(
        herd,
        state.clock.yearIndex * 365 + state.clock.day,
      ) === null
    ) {
      actions.push({
        id: `poultry:next:movement:${herd.id}`,
        kind: 'event',
        message: `${herd.id} has movements on file but no movement certificate: issue one before selling eggs, birds or carcasses`,
        severity: 'medium',
        enablingTool: 'manage_livestock action=movement',
      });
    }
    if (herd.poultryCycle === undefined) {
      actions.push({
        id: `poultry:next:register:${herd.id}`,
        kind: 'event',
        message: `${herd.id} has no poultry lifecycle: register to unlock incubation and layer programs`,
        severity: 'low',
        enablingTool: 'manage_poultry',
        action: 'register',
      });
      continue;
    }
    for (const batch of herd.poultryCycle.batches) {
      if (
        batch.phase === 'rearing' &&
        batch.hatched > 0 &&
        batch.birdCount === 0
      ) {
        actions.push({
          id: `poultry:next:place:${batch.id}`,
          kind: 'event',
          message: `${batch.id} chicks need placement into housing`,
          severity: 'medium',
          enablingTool: 'manage_poultry',
          action: 'place',
        });
      }
      if (
        batch.phase === 'laying' &&
        (batch.photoperiodHours ?? 12) < STIMULATORY_LIGHT_HOURS
      ) {
        actions.push({
          id: `poultry:next:light:${batch.id}`,
          kind: 'event',
          message: `${herd.id} light is below ${STIMULATORY_LIGHT_HOURS}h: raise photoperiod`,
          severity: 'low',
          enablingTool: 'manage_poultry',
          action: 'light',
        });
      }
    }
    if (herd.speciesId === 'broiler') {
      const ageDays = herd.daysSinceBirth ?? 0;
      const marketWeightKg =
        SPECIES_GROWTH_CURVES['broiler']?.marketWeightKg ?? 0;
      const weightKg = herd.avgWeightKg ?? weightAtAgeKg('broiler', ageDays);
      if (
        ageDays >= BROILER_GROWOUT_DAYS ||
        (marketWeightKg > 0 && weightKg >= 0.98 * marketWeightKg)
      ) {
        actions.push({
          id: `poultry:next:process:${herd.id}`,
          kind: 'event',
          message: `${herd.id} is finished (${ageDays}d, ${Math.round(weightKg * 10) / 10}kg/head): send it to processing for a meat sale`,
          severity: 'medium',
          enablingTool: 'send_to_processing',
        });
      }
    }
    if ((herd.productUnits ?? 0) >= 12) {
      actions.push({
        id: `poultry:next:collect:${herd.id}`,
        kind: 'event',
        message: `${herd.id} has accrued eggs to collect`,
        severity: 'low',
        enablingTool: 'manage_livestock action=collect',
      });
    }
    if (eggsInStore) {
      actions.push({
        id: `poultry:next:sell:${herd.id}`,
        kind: 'event',
        message: `Egg inventory is ready to sell from ${herd.id}`,
        severity: 'low',
        enablingTool: 'sell_product product=eggs',
      });
    }
  }
  return actions;
}
