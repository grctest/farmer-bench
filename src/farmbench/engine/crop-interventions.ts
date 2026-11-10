/** Applies repair, prescription and spray-drift consequences from field work. */
import { uniform } from '../core/rng.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { recordNeighbourComplaint } from './community.ts';
import { accountBalanceCents, post } from './ledger.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import { repairTileBlowout } from './tile-drainage.ts';
import {
  planterDepthFactor,
  populationYieldFactor,
  timingSlopeForCrop,
} from './timing-curves.ts';
import {
  dailyWeather,
  driftDepositionFactor,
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

/** Seedbed yield factor from planter depth and target population. */
export function plantingSeedbedFactor(input: {
  readonly cropId: string;
  readonly acres: number;
  readonly effectData: PlantEffect;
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
  return Math.max(0, Math.min(1, factor));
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
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || field.drainage === undefined) return state;
  const drainage = repairTileBlowout(field.drainage);
  const ledger =
    effectData.repairCostCents <= 0
      ? state.ledger
      : post(state.ledger, completedClock, `Repair tile (${order.id})`, [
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
        ]);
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
  const bufferM = CROP_PROTECTION_LABELS[effectData.productId]?.bufferM ?? 0;
  const sourceM = fieldLocationFromId(field.id);
  const notices = [...state.notices];
  let next = state;
  let complained = false;
  for (const neighbour of state.neighbours ?? []) {
    if (
      !neighbour.sensitiveCrop &&
      neighbour.kind !== 'beekeeper' &&
      neighbour.kind !== 'water_body' &&
      neighbour.kind !== 'town'
    ) {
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
    if (roll > Math.min(1, factor * 1.5)) continue;
    const noticeId = `NOTICE-SPRAY-DRIFT-${order.id}-${neighbour.id}`;
    if (notices.some((notice) => notice.id === noticeId)) continue;
    next = recordNeighbourComplaint(next, neighbour.id, completedClock);
    notices.push({
      id: noticeId,
      day: completedClock.day,
      phase: completedClock.phase,
      code: 'SPRAY_DRIFT_COMPLAINT',
      message: `${neighbour.name} reported spray drift from ${field.id}`,
    });
    complained = true;
  }
  return complained ? { ...next, notices } : state;
}
