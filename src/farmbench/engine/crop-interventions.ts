/** Applies repair, prescription and spray-drift consequences from field work. */
import { seedRateSeedsPerAcre } from '../catalog/seed-populations.ts';
import { uniform } from '../core/rng.ts';
import {
  bearingAlignmentDeg,
  CROP_PROTECTION_LABELS,
  type ReiOverrideConsequence,
  reiOverrideConsequence,
  windTowardSensitiveFromBearing,
} from './application-constraints.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import {
  driftComplaintRisk,
  neighbourDriftGeometry,
  neighbourIsDriftExposed,
  neighbourNotificationActive,
  recordDriftComplaint,
  sensitiveNeighbourForSpray,
} from './community.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { pollinatorNoticeActive } from './sprayer-hygiene.ts';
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
  type FieldLocation,
  type FieldWeatherProfile,
  fieldLocationFromId,
  fieldWeather,
  fieldWeatherProfileForField,
  weatherForStateRead,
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
  /** Catalog seed-rate unit and blend component for population conversion. */
  readonly seedRateUnit?: string;
  readonly seedRateComponent?: string;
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
    const rawSeedsPerAcre = Math.max(
      0,
      input.effectData.seedUnits / input.acres,
    );
    // The target is plants/acre, so a mass or volume seed rate (lb/ac, bu/ac)
    // must first convert through seeds-per-pound and bushel weight.
    const populationPerAcre =
      input.seedRateUnit === undefined
        ? rawSeedsPerAcre
        : (seedRateSeedsPerAcre(input.cropId, {
            quantity: rawSeedsPerAcre,
            unit: input.seedRateUnit,
            ...(input.seedRateComponent === undefined
              ? {}
              : { component: input.seedRateComponent }),
          }) ?? rawSeedsPerAcre);
    factor *= populationYieldFactor({
      populationPerAcre,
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
              accountId: 'repairs',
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
  readonly driftFactor?: number;
  readonly scoutingFactor?: number;
  readonly subLabelFactor?: number;
  readonly washoffFactor?: number;
}): number {
  const scouting = input.scoutingFactor ?? 1;
  const subLabel = input.subLabelFactor ?? 1;
  const drift = Math.max(0, input.driftFactor ?? 0);
  const washoff = Math.max(0, Math.min(1, input.washoffFactor ?? 0));
  const retained =
    input.baseEfficacy * input.setupFactor * scouting * subLabel - drift * 0.15;
  const efficacy = Math.max(0, retained) * (1 - washoff);
  return Math.max(0, Math.min(1, Math.round(efficacy * 1000) / 1000));
}

export const SPRAY_WASHOFF_MAX_PCT = 0.35;
export const SPRAY_WASHOFF_RAIN_CAP_MM = 20;
export const SPRAY_DRIFT_EXPOSURE_FLOOR = 0.02;
/** Efficacy below which a washed-off pass is treated as a rainfast failure. */
export const SPRAY_RAINFAST_FAILURE_EFFICACY = 0.85;

export interface SprayPassGeometry {
  readonly windMs: number;
  readonly windDirectionDeg: number;
  readonly bufferM: number;
  readonly sourceM: FieldLocation;
}

export function sprayPassGeometry(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly day: number;
  readonly baseBufferM: number;
  readonly profile?: FieldWeatherProfile;
  readonly alignmentDeg?: number;
}): SprayPassGeometry {
  const weather = fieldWeather(
    dailyWeather(input.seed, input.day),
    input.seed,
    input.fieldId,
    input.day,
    input.profile,
  );
  return {
    windMs: weather.windMs,
    windDirectionDeg: weather.windDirectionDeg,
    bufferM: driftSetbackDistanceM({
      baseBufferM: input.baseBufferM,
      windMs: weather.windMs,
      ...(input.alignmentDeg === undefined
        ? {}
        : { alignmentDeg: input.alignmentDeg }),
    }),
    sourceM: input.profile?.locationM ?? fieldLocationFromId(input.fieldId),
  };
}

export interface FieldSprayDriftGeometry extends SprayPassGeometry {
  readonly targetM?: FieldLocation;
  readonly targetDistanceM?: number;
  readonly windTowardSensitive: boolean;
}

/**
 * One field-level drift geometry authority for the label gate, the neighbour
 * complaint settlement and the apiary exposure model. Purpose: a spray must
 * not be judged against one wind/bearing and settled against another.
 */
export function sprayDriftGeometryForField(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly seed: string;
  readonly day: number;
  readonly baseBufferM?: number;
}): FieldSprayDriftGeometry {
  const regional =
    weatherForStateRead({
      seed: input.seed,
      climate: input.state.climate,
      yearIndex: input.state.clock.yearIndex,
      day: input.day,
    }) ?? dailyWeather(input.seed, input.day);
  const weather = fieldWeather(
    regional,
    input.seed,
    input.field.id,
    input.day,
    fieldWeatherProfileForField(input.field),
  );
  const sourceM = fieldLocationFromId(input.field.id);
  const nearest = sensitiveNeighbourForSpray(input.state, {
    windDirectionDeg: weather.windDirectionDeg,
    maxOffsetDeg: 45,
    sprayedCropId: input.field.cropStand?.cropId,
  });
  const bearingDeg =
    nearest === undefined ? null : (BEARING_DEG[nearest.bearing] ?? 0);
  const alignmentDeg =
    bearingDeg === null
      ? 0
      : bearingAlignmentDeg(weather.windDirectionDeg, bearingDeg);
  const targetDistanceM =
    nearest === undefined ? undefined : nearest.distanceKm * 1000;
  const targetM =
    nearest === undefined || targetDistanceM === undefined
      ? undefined
      : (() => {
          const bearingRad = ((bearingDeg ?? 0) * Math.PI) / 180;
          return {
            xM: sourceM.xM + Math.sin(bearingRad) * targetDistanceM,
            yM: sourceM.yM + Math.cos(bearingRad) * targetDistanceM,
          };
        })();
  return {
    windMs: weather.windMs,
    windDirectionDeg: weather.windDirectionDeg,
    bufferM: driftSetbackDistanceM({
      baseBufferM: input.baseBufferM ?? 0,
      windMs: weather.windMs,
      ...(bearingDeg === null ? {} : { alignmentDeg }),
    }),
    sourceM,
    ...(targetM === undefined ? {} : { targetM }),
    ...(targetDistanceM === undefined ? {} : { targetDistanceM }),
    windTowardSensitive:
      bearingDeg !== null &&
      windTowardSensitiveFromBearing({
        windDirectionDeg: weather.windDirectionDeg,
        targetBearingDeg: bearingDeg,
        maxOffsetDeg: 45,
      }),
  };
}

export function sprayDriftExposureFromGeometry(input: {
  readonly geometry: SprayPassGeometry;
  readonly targetM: FieldLocation;
}): number {
  const dx = input.targetM.xM - input.geometry.sourceM.xM;
  const dy = input.targetM.yM - input.geometry.sourceM.yM;
  const distance = Math.hypot(dx, dy);
  return driftDepositionFactor({
    windMs: input.geometry.windMs,
    windDirectionDeg: input.geometry.windDirectionDeg,
    sourceM: input.geometry.sourceM,
    targetM: input.targetM,
    bufferM: input.geometry.bufferM,
    maxDistanceM: Math.max(2_000, distance * 2),
  });
}

export function sprayRainWashoffFactor(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly day: number;
  readonly rainfastHours: number;
  readonly profile?: FieldWeatherProfile;
}): number {
  const weather = fieldWeather(
    dailyWeather(input.seed, input.day),
    input.seed,
    input.fieldId,
    input.day,
    input.profile,
  );
  if (weather.precipMm <= 0) return 0;
  const hoursAfterSpray =
    uniform(input.seed, 'weather', input.day, 'spray-rainfast', 0) * 24;
  if (hoursAfterSpray > Math.max(0, input.rainfastHours)) return 0;
  const rainShare = Math.min(1, weather.precipMm / SPRAY_WASHOFF_RAIN_CAP_MM);
  return Math.round(rainShare * SPRAY_WASHOFF_MAX_PCT * 1000) / 1000;
}

/**
 * Wash-off across the whole rainfast window (application day plus the
 * following days the window touches), taking the strongest seeded factor. The
 * deterministic weather history is the authority, so rain after the pass can
 * still degrade efficacy and force rework.
 */
export function sprayRainWashoffFactorOverWindow(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly day: number;
  readonly rainfastHours: number;
  readonly profile?: FieldWeatherProfile;
}): number {
  const spanDays = Math.max(
    0,
    Math.ceil(Math.max(0, input.rainfastHours) / 24),
  );
  let worst = 0;
  for (let offset = 0; offset <= spanDays; offset += 1) {
    const day = input.day + offset;
    if (day > 365) break;
    const factor = sprayRainWashoffFactor({ ...input, day });
    if (factor > worst) worst = factor;
  }
  return worst;
}

// @lat: [[community-welfare#Community and welfare#Community standing]]
export function sprayComplaintMagnitude(exposureFactor: number): number {
  const exposure = Math.max(0, Math.min(1, exposureFactor));
  return Math.round((0.5 + exposure) * 1000) / 1000;
}

/** Cardinal bearing in degrees clockwise from north. */
const BEARING_DEG: Readonly<Record<string, number>> = {
  north: 0,
  east: 90,
  south: 180,
  west: 270,
};

// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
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
  const geometry = sprayDriftGeometryForField({
    state,
    field,
    seed,
    day: appliedAt.day,
    baseBufferM:
      effectData.bufferM ??
      CROP_PROTECTION_LABELS[effectData.productId]?.bufferM ??
      0,
  });
  // A live beekeeper notice reduces (but does not erase) neighbour complaint
  // odds for the spray order it covers.
  const noticeCovered = pollinatorNoticeActive(
    state,
    field.id,
    completedClock,
    order.id,
  );
  const noticeDriftFactor = noticeCovered ? 0.5 : 1;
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
    const { targetM } = neighbourDriftGeometry(neighbour, geometry.sourceM);
    const factor = sprayDriftExposureFromGeometry({ geometry, targetM });
    if (factor <= SPRAY_DRIFT_EXPOSURE_FLOOR) continue;
    const notified = neighbourNotificationActive(
      state,
      neighbour.id,
      appliedAt,
    );
    const notificationDriftFactor = notified ? 0.5 : 1;
    if (!notified) {
      const missingId = `NOTICE-NEIGHBOUR-NOT-NOTIFIED-${order.id}-${neighbour.id}`;
      if (!notices.some((notice) => notice.id === missingId)) {
        notices.push({
          id: missingId,
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'NEIGHBOUR_NOT_NOTIFIED',
          neighbourId: neighbour.id,
          message: `${neighbour.name} was exposed to spray drift from ${field.id} without a prior notify_neighbour notice.`,
          enablingTool: 'notify_neighbour',
        });
        complained = true;
      }
    }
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
        windMs: geometry.windMs,
        windDirectionDeg: geometry.windDirectionDeg,
      },
      sprayedCropId,
      0,
      geometry.sourceM,
    );
    const probability = Math.min(
      1,
      factor *
        1.5 *
        driftCover *
        driftMultiplier *
        noticeDriftFactor *
        notificationDriftFactor *
        (1 + risk),
    );
    if (roll > probability) {
      continue;
    }
    const noticeId = `NOTICE-SPRAY-DRIFT-${order.id}-${neighbour.id}`;
    if (notices.some((notice) => notice.id === noticeId)) continue;
    const filed = recordDriftComplaint(
      next,
      neighbour.id,
      {
        windMs: geometry.windMs,
        windDirectionDeg: geometry.windDirectionDeg,
      },
      sprayedCropId,
      completedClock,
      sprayComplaintMagnitude(factor * (1 + risk)),
      geometry.sourceM,
      noticeId,
    );
    next = filed?.state ?? next;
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
