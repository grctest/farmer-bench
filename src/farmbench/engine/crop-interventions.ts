/** Applies repair, prescription and spray-drift consequences from field work. */
import { uniform } from '../core/rng.ts';
import {
  CROP_PROTECTION_LABELS,
  type ReiOverrideConsequence,
  reiOverrideConsequence,
} from './application-constraints.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import {
  driftComplaintRisk,
  neighbourIsDriftExposed,
  recordNeighbourComplaint,
} from './community.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import { sprayGuardCoverFactor } from './task-assignments.ts';
import { repairTileBlowout } from './tile-drainage.ts';
import {
  planterDepthFactor,
  populationYieldFactor,
  timingSlopeForCrop,
} from './timing-curves.ts';
import {
  dailyWeather,
  driftDepositionFactor,
  driftSetbackDistanceM,
  fieldLocationFromId,
  fieldWeather,
} from './weather.ts';

type PlantEffect = Extract<
  WorkOrderEffectData,
  { readonly kind: 'plant_crop' }
>;
type SprayEffect = Extract<
  WorkOrderEffectData,
  { readonly kind: 'spray_field' }
>;
type RepairEffect = Extract<
  WorkOrderEffectData,
  { readonly kind: 'repair_tile' }
>;

// @lat: [[crop-operations#Crop operations#Interventions]]
/** Seedbed yield factor from planter depth, target population and down-force. */
export function plantingSeedbedFactor(input: {
  readonly cropId: string;
  readonly acres: number;
  readonly effectData: PlantEffect;
  /** Seedbed saturation 0..1; unknown soil defaults to a neutral 0.5. */
  readonly saturation?: number;
  /** Same-year cultivated seedbed from `applyFieldOperationCompletion`. */
  readonly seedbedPrepared?: boolean;
  readonly seedbedQuality?: number;
  readonly seedbedYearIndex?: number;
  readonly currentYearIndex?: number;
}): number {
  const timing = timingSlopeForCrop(input.cropId);
  let factor = 1;
  if (timing !== null && input.effectData.planterDepthIn !== undefined) {
    factor *= planterDepthFactor(timing.crop, input.effectData.planterDepthIn);
  }
  if (
    input.effectData.targetPopulationPerAcre !== undefined &&
    input.acres > 0
  ) {
    factor *= populationYieldFactor({
      populationPerAcre: Math.max(0, input.effectData.seedUnits / input.acres),
      optimalPopulationPerAcre: input.effectData.targetPopulationPerAcre,
    });
  }
  // executed down-force prices emergence through the seedbed
  // factor — poor soil-fit plus wrong down-force loses the stand here, not in
  // a parallel factor.
  if (input.effectData.downForcePsi !== undefined) {
    factor *= downForceEstablishmentFactor(
      input.effectData.downForcePsi,
      input.saturation !== undefined && Number.isFinite(input.saturation)
        ? input.saturation
        : 0.5,
    );
  }
  // A prepared seedbed is a bounded establishment credit only in the year it
  // was worked. A previous-year flag or an unworked field earns no bonus, and
  // the ceiling keeps a stale label from manufacturing yield.
  const currentSeedbed =
    input.seedbedPrepared === true &&
    input.currentYearIndex !== undefined &&
    input.seedbedYearIndex === input.currentYearIndex;
  const bonus = currentSeedbed
    ? Math.max(0, Math.min(1, input.seedbedQuality ?? 0)) *
      SEEDEBED_ESTABLISHMENT_BONUS_PCT
    : 0;
  return Math.max(
    0,
    Math.min(1 + SEEDEBED_ESTABLISHMENT_BONUS_PCT, factor * (1 + bonus)),
  );
}

/** Maximum establishment uplift from a same-year prepared seedbed. */
export const SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08;

/**
 * executed down-force factor. Correct band is 40..150 psi;
 * heavy down-force on saturated soil sidewall-compacts the slot, light
 * down-force in hard ground leaves seed on top. Provisional magnitudes.
 */
export function downForceEstablishmentFactor(
  downForcePsi: number | undefined,
  saturation: number,
): number {
  if (downForcePsi === undefined) return 1;
  if (!Number.isFinite(downForcePsi) || downForcePsi <= 0) return 0.95;
  let factor = 1;
  if (downForcePsi < 40 || downForcePsi > 150) factor *= 0.95;
  if (saturation > 0.85 && downForcePsi > 120) factor *= 0.93;
  if (saturation < 0.4 && downForcePsi < 40) factor *= 0.95;
  return Math.max(0.85, Math.min(1, factor));
}

/** Marks planned prescription lines applied when their product is spread. */
export function markPrescriptionsApplied(
  field: FarmState['fields'][number],
  productId: string,
  prescriptionIds: readonly string[] | undefined,
  clock: SimClock,
): FarmState['fields'][number] {
  const lines = field.prescriptions;
  if (lines === undefined || lines.length === 0) return field;
  if (prescriptionIds === undefined) return field;
  const requested = new Set(prescriptionIds);
  let changed = false;
  const next = lines.map((line) => {
    if (
      line.productId !== productId ||
      line.status !== 'planned' ||
      (requested.size > 0 && !requested.has(line.id))
    ) {
      return line;
    }
    changed = true;
    return {
      ...line,
      status: 'applied' as const,
      appliedYearIndex: clock.yearIndex,
      appliedDay: clock.day,
    };
  });
  return changed ? { ...field, prescriptions: next } : field;
}

/** Restores a blown tile run, posts the repair bill and records the inspection. */
export function applyTileRepairCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: RepairEffect,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || field.drainage === undefined) return state;
  const drainage = repairTileBlowout(field.drainage);
  const ledger =
    effectData.repairCostCents <= 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Repair tile (${order.id})`,
          [
            {
              accountId: 'structures',
              direction: 'debit',
              amountCents: effectData.repairCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: effectData.repairCostCents,
            },
          ],
        );
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    drainage: {
      ...drainage,
      lastTileInspectionDay: completedClock.day,
      lastTileInspectionYear: completedClock.yearIndex,
    },
  };
  return {
    ...state,
    fields,
    ledger,
    ...(effectData.repairCostCents <= 0
      ? {}
      : {
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }),
  };
}

/** Efficacy after streaky coverage: drift geometry steals deposit off target. */
export function sprayCoverageEfficacy(input: {
  readonly baseEfficacy: number;
  readonly setupFactor: number;
  readonly driftFactor: number;
  readonly scoutingFactor?: number;
  readonly subLabelFactor?: number;
}): number {
  const scouting = input.scoutingFactor ?? 1;
  const subLabel = input.subLabelFactor ?? 1;
  const efficacy =
    input.baseEfficacy * input.setupFactor * scouting * subLabel -
    Math.max(0, input.driftFactor) * 0.15;
  return Math.max(0, Math.min(1, Math.round(efficacy * 1000) / 1000));
}

/** Cardinal bearing in degrees clockwise from north. */
const BEARING_DEG: Readonly<Record<string, number>> = {
  north: 0,
  east: 90,
  south: 180,
  west: 270,
};

/**
 * Turns actual completed-spray wind/distance geometry into neighbour
 * complaints. The label setback is the buffer; only neighbours downwind in the
 * seeded exposure roll are harmed.
 */
export function applySprayDriftComplaints(
  state: FarmState,
  order: WorkOrderState,
  field: FarmState['fields'][number],
  effectData: SprayEffect,
  completedClock: SimClock,
  seed: string | undefined,
  driftMultiplier = 1,
): FarmState {
  if (seed === undefined || (state.neighbours ?? []).length === 0) return state;
  const appliedAt =
    order.lastProgressTick === null
      ? completedClock
      : clockAtTick(order.lastProgressTick);
  const weather = fieldWeather(
    dailyWeather(seed, appliedAt.day),
    seed,
    field.id,
    appliedAt.day,
  );
  // Wind widens the no-spray setback, so drift exposure and complaints grow
  // on gusty days. A spray ticket's explicit buffer supersedes the label and
  // reaches both the setback and the deposition target.
  const bufferM = driftSetbackDistanceM({
    baseBufferM:
      effectData.bufferM ??
      CROP_PROTECTION_LABELS[effectData.productId]?.bufferM ??
      0,
    windMs: weather.windMs,
  });
  const sourceM = fieldLocationFromId(field.id);
  // Spray-guard cover: a same-day spray_guard
  // assignment halves the drift-complaint odds at this call site only.
  const driftCover = sprayGuardCoverFactor(
    state,
    appliedAt.yearIndex,
    appliedAt.day,
  );
  const sprayedCropId = field.cropStand?.cropId;
  const notices = [...state.notices];
  let next = state;
  let complained = false;
  for (const neighbour of state.neighbours ?? []) {
    if (!neighbourIsDriftExposed(neighbour, sprayedCropId)) {
      continue;
    }
    const distanceM = Math.max(1, neighbour.distanceKm * 1000);
    const bearingRad = ((BEARING_DEG[neighbour.bearing] ?? 0) * Math.PI) / 180;
    const targetM = {
      xM: sourceM.xM + Math.sin(bearingRad) * distanceM,
      yM: sourceM.yM + Math.cos(bearingRad) * distanceM,
    };
    const factor = driftDepositionFactor({
      windMs: weather.windMs,
      windDirectionDeg: weather.windDirectionDeg,
      sourceM,
      targetM,
      bufferM,
      maxDistanceM: Math.max(2_000, distanceM * 2),
    });
    if (factor <= 0.02) continue;
    const roll = uniform(
      seed,
      'weather',
      appliedAt.yearIndex * 365 + appliedAt.day,
      `drift:${order.id}:${neighbour.id}`,
      0,
    );
    const risk = driftComplaintRisk(
      { neighbours: [neighbour] },
      {
        windMs: weather.windMs,
        windDirectionDeg: weather.windDirectionDeg,
      },
      sprayedCropId,
    );
    const probability = Math.min(
      1,
      factor * 1.5 * driftCover * driftMultiplier * (1 + risk),
    );
    if (roll > probability) {
      continue;
    }
    const noticeId = `NOTICE-SPRAY-DRIFT-${order.id}-${neighbour.id}`;
    if (notices.some((notice) => notice.id === noticeId)) continue;
    next = recordNeighbourComplaint(next, neighbour.id, completedClock);
    notices.push({
      id: noticeId,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'SPRAY_DRIFT_COMPLAINT',
      neighbourId: neighbour.id,
      message: `${neighbour.name} reported spray drift from ${field.id}`,
    });
    complained = true;
  }
  return complained ? { ...next, notices } : state;
}

/* ---------------- REI poisoning gate ------------------ */

/** Testable outcome of a worker entry decision inside an REI window. */
export interface ReiEntryOutcome {
  readonly entered: boolean;
  readonly blocked: boolean;
  readonly violation: boolean;
  readonly consequence: ReiOverrideConsequence | null;
}

/**
 * REI entry gate reusing the foundation-seam override modes: the default is
 * block; a supervisor override with logged consent converts the entry into a
 * recorded illness/WPS event via the shared consequence helper. A blocked
 * entry made anyway is the same illness plus a violation flag — one helper,
 * no second REI engine.
 */
export function reiEntryOutcome(input: {
  readonly entered: boolean;
  readonly enteredDuringRei: boolean;
  readonly overrideMode: 'blocked' | 'supervisor_override';
  readonly acknowledgedBy?: string;
}): ReiEntryOutcome {
  if (!input.entered || !input.enteredDuringRei) {
    return {
      entered: input.entered,
      blocked: false,
      violation: false,
      consequence: null,
    };
  }
  if (input.overrideMode === 'supervisor_override') {
    const acknowledged = input.acknowledgedBy ?? '';
    if (acknowledged.trim().length === 0) {
      throw new RangeError('REI override requires a logged supervisor id');
    }
    return {
      entered: true,
      blocked: false,
      violation: false,
      consequence: reiOverrideConsequence(acknowledged),
    };
  }
  return {
    entered: true,
    blocked: true,
    violation: true,
    consequence: reiOverrideConsequence('unlogged-violation'),
  };
}

/* ---------------- disease timing window ------------------ */

/** Value outcome of a fungicide pass against a no-spray control strip. */
export interface DiseaseWindowValue {
  readonly valueFactor: number;
  readonly controlFactor: number;
  readonly vsControlDelta: number;
  readonly wastedPass: boolean;
}

/**
 * Preserve-then-develop timing economics for rust/mildew/blight windows:
 * fungicide only pays inside the susceptible window; outside it the pass is
 * wasted money at the control-strip value. A resistant variety halves the
 * effective pressure and stacks with — never replaces — the window. Uses the
 * same grade/value path as the fusarium/blight helpers, not a new scheme.
 */
export function diseaseWindowSprayValue(input: {
  readonly sprayed: boolean;
  readonly sprayedInsideWindow: boolean;
  readonly varietyResistant: boolean;
  readonly diseasePressure: number;
}): DiseaseWindowValue {
  if (!Number.isFinite(input.diseasePressure)) {
    throw new RangeError('disease pressure must be finite');
  }
  const pressure =
    Math.max(0, Math.min(1, input.diseasePressure)) *
    (input.varietyResistant ? 0.5 : 1);
  const controlFactor =
    Math.round(Math.max(0.55, 1 - pressure * 0.3) * 1000) / 1000;
  const insideValue =
    Math.round(Math.min(1.02, 1 + 0.05 * (1 - pressure)) * 1000) / 1000;
  const valueFactor =
    input.sprayed && input.sprayedInsideWindow ? insideValue : controlFactor;
  return {
    valueFactor,
    controlFactor,
    vsControlDelta: Math.round((valueFactor - controlFactor) * 1000) / 1000,
    wastedPass: input.sprayed && !input.sprayedInsideWindow,
  };
}
