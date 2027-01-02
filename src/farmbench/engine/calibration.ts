// @lat: [[engine-support#Engine support utilities#Rules and calibration]]
// Purpose: calibration helpers are consumed live by engine/machinery-system.ts each tick (fuel, spray, seed error); partsLeadDays, winterisationDue and calibrationAdjustmentCents remain report/test-only.
import type { SimClock } from './clock.ts';
import type { FarmState } from './state/types.ts';
/**
 * Computes adjustments to machinery costs and performance from calibration.
 */
/** Computes the financial adjustment associated with equipment calibration. */
export function calibrationAdjustmentCents(
  baseCents: number,
  calibrationFactor: number,
): number {
  if (!Number.isFinite(baseCents) || baseCents < 0) {
    throw new RangeError('base cost must be finite and non-negative');
  }
  if (!Number.isFinite(calibrationFactor) || calibrationFactor <= 0) {
    throw new RangeError('calibration factor must be finite and positive');
  }
  return Math.round(baseCents * calibrationFactor);
}

/** Returns the rate penalty applied when equipment is not calibrated. */
export function uncalibratedRatePenalty(
  rateCents: number,
  penaltyRate: number,
): number {
  if (!Number.isFinite(rateCents) || rateCents < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  if (!Number.isFinite(penaltyRate) || penaltyRate < 0) {
    throw new RangeError('penalty rate must be finite and non-negative');
  }
  return Math.round(rateCents * penaltyRate);
}

/** Equipment kinds that carry their own published calibration routine. Every kind
 * needs an entry in both interval/hour tables; baler and mulcher routines are
 * provisional with bounded effects. */
export const CALIBRATION_KINDS = [
  'planter',
  'sprayer',
  'combine',
  'tyres',
  'cultivator_depth',
  'irrigation',
  'tmr_mixer',
  'thermostat',
  'milking_parlor',
  'mower',
  'baler',
  'mulcher',
] as const;

/** One machine calibration kind. */
export type CalibrationKind = (typeof CALIBRATION_KINDS)[number];

/** Worker hours a calibration routine consumes, by kind. */
export const CALIBRATION_WORKER_HOURS: Readonly<
  Record<CalibrationKind, number>
> = {
  planter: 1,
  sprayer: 1,
  combine: 2,
  tyres: 0.5,
  cultivator_depth: 1,
  irrigation: 1,
  tmr_mixer: 1,
  thermostat: 1,
  milking_parlor: 1.5,
  mower: 1,
  baler: 1,
  mulcher: 1,
};

/** Days between a kind's calibration and the next due routine. */
export const CALIBRATION_INTERVAL_DAYS: Readonly<
  Record<CalibrationKind, number>
> = {
  planter: 365,
  sprayer: 180,
  combine: 365,
  tyres: 365,
  cultivator_depth: 365,
  irrigation: 180,
  tmr_mixer: 180,
  thermostat: 180,
  milking_parlor: 180,
  mower: 365,
  baler: 365,
  mulcher: 365,
};

/**
 * Calibration stamps a delivered machine ships with, keyed by its catalog kind
 * (with a few equipment-id-only specialists). Shared by the opening fleet and
 * the acquisition paths so a fresh unit is never "never calibrated" on day 0.
 */
export function deliveredCalibrationDaysForMachine(
  input: {
    readonly equipmentId?: string;
    readonly kind?: string;
  },
  ordinal: number,
): Record<string, number> | undefined {
  const byKind: Readonly<Record<string, readonly CalibrationKind[]>> = {
    tractor: ['tyres'],
    mower: ['mower', 'tyres'],
    combine: ['combine', 'tyres'],
    sprayer: ['sprayer', 'tyres'],
    truck: ['tyres'],
    loader: ['tyres'],
    planter: ['planter'],
    tillage: ['cultivator_depth'],
    irrigation: ['irrigation'],
    baler: ['baler'],
    mulcher: ['mulcher'],
  };
  const byId: Readonly<Record<string, readonly CalibrationKind[]>> = {
    bulk_tank: ['thermostat'],
    tmr_mixer: ['tmr_mixer'],
    milking_parlor: ['milking_parlor'],
    irrigation_pivot: ['irrigation'],
  };
  const kinds =
    byId[input.equipmentId ?? ''] ?? byKind[input.kind ?? ''] ?? [];
  if (kinds.length === 0) return undefined;
  const stamped: Record<string, number> = {};
  for (const kind of kinds) stamped[kind] = ordinal;
  return stamped;
}

/**
 * Mower setup for forage-quality settlement: cutting height, conditioner and
 * windrow width as state-derived inputs (mm, boolean, m). Optional, so legacy
 * machines stay neutral.
 */
export interface MowerSettings {
  readonly cuttingHeightMm?: number;
  readonly conditionerEngaged?: boolean;
  readonly windrowWidthM?: number;
}

declare module './state/land-state.ts' {
  interface MachineState {
    readonly mowerSettings?: MowerSettings;
  }
}

/** Provisional target cutting height (mm) for a mower's published band. */
export const MOWER_CUTTING_HEIGHT_TARGET_MM = 70;
/** Provisional tolerance (mm) around the target before feed value suffers. */
export const MOWER_CUTTING_HEIGHT_TOLERANCE_MM = 20;
/** Physical range (mm) a mower cutting-height setting may be entered at. */
export const MOWER_CUTTING_HEIGHT_BOUNDS_MM = { min: 20, max: 300 } as const;
/** Physical range (m) a mower windrow-width setting may be entered at. */
export const MOWER_WINDROW_WIDTH_BOUNDS_M = { min: 0.5, max: 20 } as const;
/** Maximum disclosed forage quality loss from mower setup, percent. */
export const MOWER_MAX_QUALITY_LOSS_PCT = 8;

/** Bounded forage quality loss from mower setup outside its tolerance band. */
export function mowerCutQualityLossPct(settings: MowerSettings = {}): number {
  const height = settings.cuttingHeightMm;
  const deviation =
    typeof height === 'number' && Number.isFinite(height)
      ? Math.abs(height - MOWER_CUTTING_HEIGHT_TARGET_MM)
      : 0;
  const excess = Math.max(0, deviation - MOWER_CUTTING_HEIGHT_TOLERANCE_MM);
  const conditionerPenalty = settings.conditionerEngaged === false ? 1 : 0;
  return Math.min(
    MOWER_MAX_QUALITY_LOSS_PCT,
    Math.round((excess * 0.2 + conditionerPenalty) * 10) / 10,
  );
}

/** Bale density range (kg/m3) accepted from `configure_machine`. */
export const BALE_DENSITY_BOUNDS_KG_M3 = { min: 100, max: 250 } as const;

/** Density at which the bale-quantity factor is neutral (1.0). */
export const BALE_DEFAULT_DENSITY_KG_PER_M3 = 160;

/**
 * Bounded bale-quantity multiplier from a persisted baler density setting.
 * Purpose: a denser bale setting recovers more of the windrow per acre, but the
 * effect is capped so it can never inflate yield beyond the windrow's own mass.
 * Owner: engine/calibration; Sync: absent or neutral density returns 1 so
 * legacy runs and hashes stay unchanged.
 */
export function baleSettingsQuantityFactor(
  settings: { readonly densityKgPerM3?: number } | undefined,
): number {
  const density = settings?.densityKgPerM3;
  if (density === undefined || !Number.isFinite(density)) return 1;
  const clamped = Math.max(
    BALE_DENSITY_BOUNDS_KG_M3.min,
    Math.min(BALE_DENSITY_BOUNDS_KG_M3.max, density),
  );
  const factor = Math.max(
    0.9,
    Math.min(1.1, clamped / BALE_DEFAULT_DENSITY_KG_PER_M3),
  );
  return Math.round(factor * 1000) / 1000;
}

/**
 * Maximum disclosed bale quality loss from an overdue baler pickup/density
 * setting. Provisional estimate/low; bounded so a missed routine cannot erase
 * a whole forage lot. Owner: engine/calibration; no new price is introduced.
 */
export const BALER_MAX_QUALITY_LOSS_PCT = 6;

/** Bounded bale quality loss from the baler calibration debit. */
export function balerCalibrationLossPct(overdue: boolean): number {
  return overdue ? BALER_MAX_QUALITY_LOSS_PCT : 0;
}

/**
 * Maximum disclosed residue-incorporation loss from an overdue mulcher
 * setting. Provisional estimate/low; bounded and price-free. Owner:
 * engine/calibration.
 */
export const MULCHER_MAX_RESIDUE_LOSS_PCT = 5;

/** Bounded residue-incorporation loss from the mulcher calibration debit. */
export function mulcherCalibrationLossPct(overdue: boolean): number {
  return overdue ? MULCHER_MAX_RESIDUE_LOSS_PCT : 0;
}

/** Whether the kind's calibration is due on a given day. */
export function calibrationDue(
  kind: CalibrationKind,
  lastCalibratedDay: number,
  currentDay: number,
): boolean {
  if (!CALIBRATION_KINDS.includes(kind)) {
    throw new RangeError(`unknown calibration kind: ${kind}`);
  }
  if (
    !Number.isSafeInteger(lastCalibratedDay) ||
    !Number.isSafeInteger(currentDay)
  ) {
    throw new RangeError('calibration days must be safe integers');
  }
  if (currentDay < lastCalibratedDay) {
    return false;
  }
  return currentDay - lastCalibratedDay >= CALIBRATION_INTERVAL_DAYS[kind];
}

/** Planting rate error between the label plan and the applied population. */
export function seedRateErrorPct(input: {
  readonly targetPlantsPerAc: number;
  readonly actualPlantsPerAc: number;
}): number {
  const { targetPlantsPerAc, actualPlantsPerAc } = input;
  if (!Number.isFinite(targetPlantsPerAc) || targetPlantsPerAc <= 0) {
    throw new RangeError('target population must be positive');
  }
  if (!Number.isFinite(actualPlantsPerAc) || actualPlantsPerAc <= 0) {
    throw new RangeError('actual population must be positive');
  }
  const errorPct = (actualPlantsPerAc - targetPlantsPerAc) / targetPlantsPerAc;
  return Math.round(Math.abs(errorPct) * 10_000) / 10_000;
}

/** Uneven-emergence penalty from the squared planting-rate error. */
export function unevenEmergencePenaltyPct(errorPct: number): number {
  if (!Number.isFinite(errorPct) || errorPct < 0) {
    throw new RangeError('planting error must be finite and non-negative');
  }
  return Math.round(Math.min(1, errorPct * errorPct) * 10_000) / 10_000;
}

/** Applied rate error between the label rate and the sprayer's output. */
export function sprayerAppliedRateErrorPct(input: {
  readonly targetRateLbPerAcre: number;
  readonly actualRateLbPerAcre: number;
}): number {
  const { targetRateLbPerAcre, actualRateLbPerAcre } = input;
  if (!Number.isFinite(targetRateLbPerAcre) || targetRateLbPerAcre <= 0) {
    throw new RangeError('target rate must be positive');
  }
  if (!Number.isFinite(actualRateLbPerAcre) || actualRateLbPerAcre < 0) {
    throw new RangeError('actual rate must be finite and non-negative');
  }
  const errorPct =
    (actualRateLbPerAcre - targetRateLbPerAcre) / targetRateLbPerAcre;
  return Math.round(Math.abs(errorPct) * 10_000) / 10_000;
}

/** Overlap reduction a fresh RTK guidance kit removes (10%). */
const RTK_FRESH_OVERLAP_REDUCTION = 0.1;
/** Overlap reduction a lapsed RTK guidance signal still removes (5%). */
const RTK_LAPSED_OVERLAP_REDUCTION = 0.05;

/** GPS guidance overlap reduction, with RTK strength and lapse effects. */
export function gpsOverlapReductionPct(input: {
  readonly autosteer: boolean;
  readonly rtkAvailable: boolean;
  readonly rtkLapsedDays?: number;
}): number {
  const { autosteer, rtkAvailable } = input;
  if (!autosteer) return 0;
  if (rtkAvailable) return RTK_FRESH_OVERLAP_REDUCTION;
  const lapseDays = input.rtkLapsedDays ?? 0;
  if (!Number.isSafeInteger(lapseDays) || lapseDays < 0) {
    throw new RangeError('RTK lapse must be a non-negative safe integer');
  }
  if (lapseDays > 0) return RTK_LAPSED_OVERLAP_REDUCTION;
  return 0;
}

/**
 * Overlap waste share for a sprayer given its guidance kit and lapse stamp.
 * Purpose: prices overlap from guidance strength (`gpsOverlapReductionPct`)
 * rather than kit presence alone — a fresh RTK kit eliminates the published
 * 7.5% lapsed waste, a lapsed signal recovers half the benefit, and an
 * unguided sprayer keeps the published 7.5% waste. Owner: engine/calibration.
 * Sync: the Night consequence pass and the spray completion charge both call
 * this helper so they price the same overlap share.
 */
export function sprayerOverlapWastePct(input: {
  readonly rtkInstalled: boolean;
  readonly rtkLapsedDays?: number;
}): number {
  const lapseDays =
    input.rtkLapsedDays !== undefined &&
    Number.isFinite(input.rtkLapsedDays) &&
    input.rtkLapsedDays > 0
      ? Math.round(input.rtkLapsedDays)
      : 0;
  const reduction = gpsOverlapReductionPct({
    autosteer: input.rtkInstalled,
    rtkAvailable: input.rtkInstalled && lapseDays === 0,
    rtkLapsedDays: lapseDays,
  });
  const strength = Math.max(
    0,
    Math.min(1, reduction / RTK_FRESH_OVERLAP_REDUCTION),
  );
  return (
    Math.round(LAPSED_OVERLAP_WASTE_PCT * (1 - strength) * 10_000) / 10_000
  );
}

/** Parts lead time in days, with peak-season delay. */
export function partsLeadDays(inStock: boolean, peakSeason: boolean): number {
  if (typeof inStock !== 'boolean') {
    throw new TypeError('inStock must be a boolean');
  }
  if (typeof peakSeason !== 'boolean') {
    throw new TypeError('peakSeason must be a boolean');
  }
  if (inStock) return 2;
  return peakSeason ? 14 : 7;
}

/** Whether a machine must be winterised before a cold-snap freezes it. */
export function winterisationDue(
  winterised: boolean,
  coldSnap: boolean,
): boolean {
  if (typeof winterised !== 'boolean') {
    throw new TypeError('winterised must be a boolean');
  }
  if (!coldSnap) return false;
  return !winterised;
}

/* ------------------------------------------------------------------ */
/* 09 machinery gaps: calibration debits that bite through field work. */
/* */
/* Never-calibrated (or lapsed) kit changes seeding error, applied */
/* rate, overlap and fuel burn. Each applier maps an overdue debit to */
/* a bounded multiplier or error share; the machinery tick applies */
/* them to active work, and calibrate_equipment clears them by kind. */
/* ------------------------------------------------------------------ */

/** Seeding population error when the planter debit is overdue (12%). */
export const UNCALIBRATED_SEED_ERROR_PCT = 0.12;

/** Chemical over-application when the sprayer debit is overdue (15%). */
export const UNCALIBRATED_SPRAY_OVERAPPLY_PCT = 0.15;

/** Input overlap waste when guidance/RTK has lapsed (7.5%, within 5–10%). */
export const LAPSED_OVERLAP_WASTE_PCT = 0.075;

/** Fuel-burn uplift from soft/wrong-pressure tyres (8%). */
export const SOFT_TYRE_FUEL_UPLIFT_PCT = 0.08;

/** Fuel-burn uplift while the combine settings debit is overdue (5%). */
export const UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT = 0.05;

/** Draft uplift while the planter debit is overdue (heavier pull, 8%). */
export const UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT = 0.08;

/** Pressure-loss uplift while the sprayer debit is overdue (5%). */
export const UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT = 0.05;

/**
 * Whether a calibration kind is overdue. A machine with no record for the
 * kind is treated as never calibrated, so the debit bites from the first day.
 */
export function calibrationOverdue(
  kind: CalibrationKind,
  lastCalibratedOrdinal: number | null | undefined,
  currentOrdinal: number,
): boolean {
  if (!CALIBRATION_KINDS.includes(kind)) {
    throw new RangeError(`unknown calibration kind: ${kind}`);
  }
  if (!Number.isSafeInteger(currentOrdinal) || currentOrdinal < 0) {
    throw new RangeError(
      'current day ordinal must be a non-negative safe integer',
    );
  }
  if (lastCalibratedOrdinal === null || lastCalibratedOrdinal === undefined) {
    return true;
  }
  if (
    !Number.isSafeInteger(lastCalibratedOrdinal) ||
    lastCalibratedOrdinal < 0 ||
    lastCalibratedOrdinal > currentOrdinal
  ) {
    throw new RangeError(
      'last calibrated ordinal must not exceed the current day',
    );
  }
  return (
    currentOrdinal - lastCalibratedOrdinal >= CALIBRATION_INTERVAL_DAYS[kind]
  );
}

/** Seeding population error share (0..1) from the planter debit. */
export function planterSeedErrorPct(planterOverdue: boolean): number {
  return planterOverdue ? UNCALIBRATED_SEED_ERROR_PCT : 0;
}

/** Chemical over-application share (0..1) from the sprayer debit. */
export function sprayerOverapplyPct(sprayerOverdue: boolean): number {
  return sprayerOverdue ? UNCALIBRATED_SPRAY_OVERAPPLY_PCT : 0;
}

/**
 * Ration output debit (0..1) when the mixer's ration setting is overdue.
 * Purpose: the mixed-lot seam persists this at mix time so a later feed or
 * herd change cannot erase a mis-set wagon. Owner: engine/calibration;
 * Sync: consumed by the TMR mixing handler and the ration evaluator, and
 * bounded so an overdue setting cannot zero out production.
 */
export const TMR_CALIBRATION_OUTPUT_DEBIT_PCT = 0.1;

/** Ration output debit (0..1) for an overdue mixer calibration. */
export function tmrCalibrationDebitPct(mixerOverdue: boolean): number {
  return mixerOverdue ? TMR_CALIBRATION_OUTPUT_DEBIT_PCT : 0;
}

/** Input overlap waste share (0..1) when RTK guidance has lapsed. */
export function overlapWastePct(rtkLapsed: boolean): number {
  return rtkLapsed ? LAPSED_OVERLAP_WASTE_PCT : 0;
}

/** Fuel-burn uplift share (0..1) from the tyres debit. */
export function tyreFuelUpliftPct(tyresOverdue: boolean): number {
  return tyresOverdue ? SOFT_TYRE_FUEL_UPLIFT_PCT : 0;
}

/**
 * Extra draft from a stale cultivator depth gauge (0..1). Owner:
 * engine/calibration; the machinery regime consumes this on till passes so a
 * neglected gauge has a real fuel consequence rather than an advisory notice.
 */
export const CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT = 0.03;

/** Cultivator-depth fuel uplift, zero while the gauge is current. */
export function cultivatorDepthFuelUpliftPct(overdue: boolean): number {
  return overdue ? CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT : 0;
}

/**
 * Combined fuel-burn uplift (0..1) for an active order from every overdue
 * machinery debit that touches draft and burn: planter, sprayer, combine,
 * tyres and the cultivator depth gauge. Bounded so stacked neglect cannot
 * more than double consumption.
 */
export function calibrationFuelUpliftPct(input: {
  readonly planterOverdue: boolean;
  readonly sprayerOverdue: boolean;
  readonly combineOverdue: boolean;
  readonly tyresOverdue: boolean;
  readonly cultivatorDepthOverdue?: boolean;
}): number {
  const uplift =
    (input.planterOverdue ? UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT : 0) +
    (input.sprayerOverdue ? UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT : 0) +
    (input.combineOverdue ? UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT : 0) +
    (input.tyresOverdue ? SOFT_TYRE_FUEL_UPLIFT_PCT : 0) +
    cultivatorDepthFuelUpliftPct(input.cultivatorDepthOverdue === true);
  return Math.round(Math.min(1, uplift) * 10_000) / 10_000;
}

export interface PartsLeadTimeExposureInput {
  readonly inStock: boolean;
  readonly peakSeason: boolean;
  readonly partsLeadTimeSettlementEnabled?: boolean;
}

export interface PartsLeadTimeExposure {
  readonly authority: string;
  readonly inStock: boolean;
  readonly peakSeason: boolean;
  readonly leadDays: number;
  readonly exposureDays: number;
  readonly settlementEnabled: boolean;
  readonly note: string;
}

export const PARTS_LEAD_TIME_AUTHORITY = 'engine/calibration#partsLeadDays';

export const PARTS_LEAD_TIME_DISCLOSURE =
  'Lead days come only from partsLeadDays (2 in stock, 14 peak, 7 otherwise). ' +
  'repairPartsDelayDays (0/5/2), SHOP_PARTS (1-5) and FALLBACK_LEAD_TIME_DAYS ' +
  '(0/14/28) are separate authorities and are not merged into this projection.';

export function partsLeadTimeExposure(
  input: PartsLeadTimeExposureInput,
): PartsLeadTimeExposure {
  if (typeof input.inStock !== 'boolean') {
    throw new TypeError('inStock must be a boolean');
  }
  if (typeof input.peakSeason !== 'boolean') {
    throw new TypeError('peakSeason must be a boolean');
  }
  const leadDays = partsLeadDays(input.inStock, input.peakSeason);
  const settlementEnabled = input.partsLeadTimeSettlementEnabled === true;
  return {
    authority: PARTS_LEAD_TIME_AUTHORITY,
    inStock: input.inStock,
    peakSeason: input.peakSeason,
    leadDays,
    exposureDays: settlementEnabled && !input.inStock ? leadDays : 0,
    settlementEnabled,
    note: PARTS_LEAD_TIME_DISCLOSURE,
  };
}

export interface MachineWinterisationDueOptions {
  readonly machineWinterisationGateEnabled?: boolean;
  readonly coldSnap?: boolean;
}

export interface MachineWinterisationDue {
  readonly authority: string;
  readonly coldSnap: boolean;
  readonly due: boolean;
  readonly machineIds: readonly string[];
  readonly gateEnabled: boolean;
  readonly note: string;
}

export const MACHINE_WINTERISATION_AUTHORITY =
  'engine/calibration#winterisationDue';

export const MACHINE_WINTERISATION_DISCLOSURE =
  'Due machines come only from winterisationDue, with winterDiesel as the ' +
  'winterised flag and the published freeze-season calendar as the cold-snap ' +
  'prior; laying up and fuel gelling remain separate authorities.';

export const WINTERISATION_COLD_SNAP_FIRST_DAY = 276;
export const WINTERISATION_COLD_SNAP_LAST_DAY = 365;

export function machineWinterisationDue(
  state: FarmState,
  clock: SimClock,
  options: MachineWinterisationDueOptions = {},
): MachineWinterisationDue {
  const coldSnap =
    options.coldSnap ??
    (clock.day >= WINTERISATION_COLD_SNAP_FIRST_DAY &&
      clock.day <= WINTERISATION_COLD_SNAP_LAST_DAY);
  const machineIds = state.machinery.machines
    .filter((machine) =>
      winterisationDue(machine.winterDiesel === true, coldSnap),
    )
    .map((machine) => machine.machineId);
  const gateEnabled = options.machineWinterisationGateEnabled === true;
  return {
    authority: MACHINE_WINTERISATION_AUTHORITY,
    coldSnap,
    due: machineIds.length > 0,
    machineIds,
    gateEnabled,
    note: MACHINE_WINTERISATION_DISCLOSURE,
  };
}
