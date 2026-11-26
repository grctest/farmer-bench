/**
 * Vertebrate crop depredation and physical protection.
 *
 * Pressure is seeded and field-addressed, so replays are bit-identical. A field
 * only enters the wildlife model once the agent records an observation or
 * installs a control: fields without the seam return a damage factor of exactly
 * 1, which keeps standard runs unchanged.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { economicThresholdPressure } from './pests.ts';
import type {
  FieldState,
  WildlifeControlRecord,
  WildlifeObservationRecord,
} from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[precision-agronomy#Vertebrate pests]]
/** Published vertebrate pest profiles with provisional damage and season bands. */
export const WILDLIFE_PROFILES = {
  deer: {
    id: 'deer',
    name: 'Deer',
    crops: ['corn', 'soybean', 'alfalfa', 'wheat'],
    peakDay: 210,
    spreadDays: 150,
    vulnerableFromDay: 0,
    vulnerableToDay: 365,
    damagePerAnimalDay: 0.045,
  },
  goose: {
    id: 'goose',
    name: 'Geese',
    crops: ['corn', 'soybean', 'wheat'],
    peakDay: 120,
    spreadDays: 90,
    vulnerableFromDay: 0,
    vulnerableToDay: 45,
    damagePerAnimalDay: 0.03,
  },
  crow: {
    id: 'crow',
    name: 'Crows',
    crops: ['corn', 'soybean', 'sunflower'],
    peakDay: 200,
    spreadDays: 100,
    vulnerableFromDay: 40,
    vulnerableToDay: 140,
    damagePerAnimalDay: 0.025,
  },
  vole: {
    id: 'vole',
    name: 'Voles',
    crops: ['alfalfa', 'corn', 'soybean'],
    peakDay: 30,
    spreadDays: 120,
    vulnerableFromDay: 0,
    vulnerableToDay: 365,
    damagePerAnimalDay: 0.05,
  },
  rabbit: {
    id: 'rabbit',
    name: 'Rabbits',
    crops: ['alfalfa', 'soybean', 'wheat'],
    peakDay: 60,
    spreadDays: 110,
    vulnerableFromDay: 0,
    vulnerableToDay: 90,
    damagePerAnimalDay: 0.035,
  },
} as const;

/** One vertebrate pest id. */
export type WildlifeId = keyof typeof WILDLIFE_PROFILES;

/** Stable id order used to address deterministic draws. */
export const WILDLIFE_IDS = Object.keys(
  WILDLIFE_PROFILES,
) as readonly WildlifeId[];

/** Published physical and deterrent control profiles (provisional efficacy). */
export const WILDLIFE_CONTROLS = {
  deer_fence: {
    id: 'deer_fence',
    name: 'Deer exclusion fence',
    targetIds: ['deer'],
    costCentsPerAcre: 5200,
    efficacy: 0.78,
    persistenceDays: 365,
    habituationPerDay: 0,
  },
  bird_netting: {
    id: 'bird_netting',
    name: 'Bird netting',
    targetIds: ['crow', 'goose'],
    costCentsPerAcre: 3400,
    efficacy: 0.7,
    persistenceDays: 120,
    habituationPerDay: 0.0005,
  },
  repellent: {
    id: 'repellent',
    name: 'Olfactory repellent',
    targetIds: ['deer', 'rabbit', 'goose'],
    costCentsPerAcre: 900,
    efficacy: 0.38,
    persistenceDays: 30,
    habituationPerDay: 0.009,
  },
  rodent_control: {
    id: 'rodent_control',
    name: 'Rodent baiting and burrow treatment',
    targetIds: ['vole'],
    costCentsPerAcre: 1400,
    efficacy: 0.62,
    persistenceDays: 60,
    habituationPerDay: 0.002,
  },
} as const;

/** One wildlife-control id. */
export type WildlifeControlId = keyof typeof WILDLIFE_CONTROLS;

/** Upper bound on retained controls per field. */
export const MAX_WILDLIFE_CONTROLS_PER_FIELD = 4;

/** Upper bound on retained scouting records per field. */
export const MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12;

/** Observations older than this many days are stale for alerts and damage. */
export const WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30;

/** Largest single-field damage share attributable to vertebrates. */
export const MAX_WILDLIFE_DAMAGE_SHARE = 0.4;

/** Provisional crop value used to price vertebrate pressure and controls. */
export const WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000;

/** True when a string names a published vertebrate pest. */
export function isWildlifeId(value: string): value is WildlifeId {
  return Object.hasOwn(WILDLIFE_PROFILES, value);
}

/** True when a string names a published wildlife control. */
export function isWildlifeControlId(value: string): value is WildlifeControlId {
  return Object.hasOwn(WILDLIFE_CONTROLS, value);
}

/** Days since planting for a field stand, or -1 when nothing is planted. */
function daysPlantedFor(field: FieldState, clock: SimClock): number {
  const stand = field.cropStand;
  if (stand === undefined) return -1;
  return (
    (clock.yearIndex - stand.plantingYear) * 365 + clock.day - stand.plantingDay
  );
}

// @lat: [[precision-agronomy#Vertebrate pests#Seeded pressure]]
/** Seeded 0..1 pressure by species for one field and day. */
export function wildlifePressure(
  seed: string,
  clock: SimClock,
  field: FieldState,
): Readonly<Record<string, number>> {
  const cropId = field.cropStand?.cropId ?? 'fallow';
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    'wildlife',
    'field',
    field.id,
  );
  const values: Record<string, number> = {};
  for (const [index, id] of WILDLIFE_IDS.entries()) {
    const profile = WILDLIFE_PROFILES[id];
    if (!(profile.crops as readonly string[]).includes(cropId)) {
      values[id] = 0;
      continue;
    }
    const raw = uniform(seed, 'wildlife', clock.day, phase, index);
    const distance = Math.abs(clock.day - profile.peakDay);
    const seasonal =
      0.25 + 0.75 * Math.max(0, 1 - distance / profile.spreadDays);
    values[id] = Math.round(raw * seasonal * 100) / 100;
  }
  return values;
}

/** Noisy agent-visible estimate of wildlife pressure for one field. */
export function wildlifeObservation(
  field: FieldState,
  clock: SimClock,
  seed: string,
  noiseMultiplier = 1,
): Readonly<Record<string, number>> {
  const truth = wildlifePressure(seed, clock, field);
  if (WILDLIFE_IDS.every((id) => (truth[id] ?? 0) === 0)) {
    return Object.fromEntries(WILDLIFE_IDS.map((id) => [id, 0]));
  }
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    'wildlife',
    'scout',
    field.id,
  );
  const clampedNoise = Number.isFinite(noiseMultiplier)
    ? Math.min(2, Math.max(0.5, noiseMultiplier))
    : 1;
  const values: Record<string, number> = {};
  for (const [index, id] of WILDLIFE_IDS.entries()) {
    const raw = uniform(seed, 'wildlife', clock.day, phase, 20 + index);
    const noise = (raw - 0.5) * 0.5 * clampedNoise;
    values[id] = Math.max(
      0,
      Math.min(1, Math.round(((truth[id] ?? 0) + noise) * 100) / 100),
    );
  }
  return values;
}

/** Effective efficacy of one installed control on a given day. */
export function controlEfficacy(
  control: WildlifeControlRecord,
  clock: SimClock,
): number {
  const profile = WILDLIFE_CONTROLS[control.controlId as WildlifeControlId];
  if (profile === undefined) return 0;
  const elapsed = Math.max(
    0,
    (clock.yearIndex - control.installedYearIndex) * 365 +
      clock.day -
      control.installedDay,
  );
  if (elapsed > profile.persistenceDays) return 0;
  return Math.max(
    0,
    Math.round(
      (profile.efficacy - elapsed * profile.habituationPerDay) * 1000,
    ) / 1000,
  );
}

/** Economic threshold and payback for one vertebrate control on a field. */
export function wildlifeTreatmentDecision(
  control: (typeof WILDLIFE_CONTROLS)[WildlifeControlId],
  observedPressure: number,
  cropValueCentsPerAcre: number = WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
): {
  readonly treat: boolean;
  readonly economicThreshold: number;
  readonly preventableLossCentsPerAcre: number;
  readonly netBenefitCentsPerAcre: number;
} {
  const targets = WILDLIFE_IDS.filter((id) =>
    (control.targetIds as readonly string[]).includes(id),
  );
  const exposureDays = Math.max(
    1,
    ...targets.map((id) => {
      const profile = WILDLIFE_PROFILES[id];
      return Math.min(120, profile.vulnerableToDay - profile.vulnerableFromDay);
    }),
  );
  const maxLossPct = Math.min(
    1,
    ...targets.map(
      (id) => WILDLIFE_PROFILES[id].damagePerAnimalDay * exposureDays,
    ),
  );
  const economicThreshold = economicThresholdPressure({
    cropValueCentsPerAcre,
    maxYieldLossPct: maxLossPct,
    treatmentCostCentsPerAcre: control.costCentsPerAcre,
    treatmentEfficacy: control.efficacy,
  });
  const preventableLossCentsPerAcre = Math.round(
    observedPressure * cropValueCentsPerAcre * maxLossPct * control.efficacy,
  );
  const netBenefitCentsPerAcre =
    preventableLossCentsPerAcre - control.costCentsPerAcre;
  return {
    treat: observedPressure >= economicThreshold && netBenefitCentsPerAcre > 0,
    economicThreshold: Math.round(economicThreshold * 1000) / 1000,
    preventableLossCentsPerAcre,
    netBenefitCentsPerAcre,
  };
}

/**
 * One suppression authority for installed controls: only a control that is
 * still working (positive efficacy) for the target species reduces damage.
 * Expired or non-target controls leave the species loss untouched.
 */
export function wildlifeControlSuppressionForSpecies(
  field: FieldState,
  speciesId: string,
  clock: SimClock,
): number {
  let suppression = 1;
  for (const control of field.wildlife?.controls ?? []) {
    const profile = WILDLIFE_CONTROLS[control.controlId as WildlifeControlId];
    if (
      profile === undefined ||
      !(profile.targetIds as readonly string[]).includes(speciesId)
    ) {
      continue;
    }
    const efficacy = controlEfficacy(control, clock);
    if (efficacy <= 0) continue;
    suppression = Math.min(suppression, 1 - efficacy);
  }
  return Math.max(0, Math.min(1, suppression));
}

/** Whole-field yield multiplier from vertebrate damage (1 when unmodelled). */
export function wildlifeFieldFactor(
  field: FieldState,
  clock: SimClock,
  seed: string,
): number {
  const wildlife = field.wildlife;
  const daysPlanted = daysPlantedFor(field, clock);
  if (wildlife === undefined || daysPlanted < 0) return 1;
  // Damage follows the seeded pressure whenever the field carries a wildlife
  // seam, whether or not a control is installed. A control only suppresses an
  // existing loss; it never creates one.
  const pressure = wildlifePressure(seed, clock, field);
  const cheapestControl = wildlife.controls.reduce<
    (typeof WILDLIFE_CONTROLS)[WildlifeControlId] | undefined
  >((cheapest, control) => {
    const profile = WILDLIFE_CONTROLS[control.controlId as WildlifeControlId];
    if (profile === undefined) return cheapest;
    return cheapest === undefined ||
      profile.costCentsPerAcre < cheapest.costCentsPerAcre
      ? profile
      : cheapest;
  }, undefined);
  const pressureFloor = economicThresholdPressure({
    cropValueCentsPerAcre: WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
    maxYieldLossPct: 1,
    treatmentCostCentsPerAcre: cheapestControl?.costCentsPerAcre ?? 0,
    treatmentEfficacy: cheapestControl?.efficacy ?? 1,
  });
  let damage = 0;
  for (const id of WILDLIFE_IDS) {
    const profile = WILDLIFE_PROFILES[id];
    if (
      daysPlanted < profile.vulnerableFromDay ||
      daysPlanted > profile.vulnerableToDay
    ) {
      continue;
    }
    const speciesPressure = pressure[id] ?? 0;
    if (speciesPressure < pressureFloor) continue;
    const bestSuppression = wildlifeControlSuppressionForSpecies(
      field,
      id,
      clock,
    );
    damage += speciesPressure * profile.damagePerAnimalDay * bestSuppression;
  }
  const capped = Math.min(MAX_WILDLIFE_DAMAGE_SHARE, damage);
  return Math.round((1 - capped) * 1000) / 1000;
}

/** Most recent non-stale wildlife observation on a field. */
export function freshWildlifeObservation(
  field: FieldState,
  clock: SimClock,
): WildlifeObservationRecord | undefined {
  const records = field.wildlife?.observations ?? [];
  for (let index = records.length - 1; index >= 0; index -= 1) {
    const record = records[index];
    if (record === undefined) continue;
    const ageDays =
      (clock.yearIndex - record.yearIndex) * 365 + clock.day - record.day;
    if (ageDays >= 0 && ageDays <= WILDLIFE_OBSERVATION_MAX_AGE_DAYS) {
      return record;
    }
  }
  return undefined;
}

/** Highest agent-observed pressure from a fresh observation, or 0. */
export function observedWildlifePressure(
  field: FieldState,
  clock?: SimClock,
): number {
  const records = field.wildlife?.observations ?? [];
  const latest =
    clock === undefined
      ? records.at(-1)
      : freshWildlifeObservation(field, clock);
  if (latest === undefined) return 0;
  let highest = 0;
  for (const value of Object.values(latest.values)) {
    highest = Math.max(highest, value);
  }
  return highest;
}

/**
 * Observation status shared by the status read and the damage path: a stale or
 * never-taken observation reports null pressure with its age so the tool can
 * label it honestly instead of displaying stale values as current.
 */
export function observedWildlifePressureStatus(
  field: FieldState,
  clock: SimClock,
): {
  readonly pressure: number | null;
  readonly observationAgeDays: number | null;
  readonly stale: boolean;
} {
  const records = field.wildlife?.observations ?? [];
  const latest = records.at(-1);
  if (latest === undefined) {
    return { pressure: null, observationAgeDays: null, stale: false };
  }
  const ageDays =
    (clock.yearIndex - latest.yearIndex) * 365 + clock.day - latest.day;
  const fresh = freshWildlifeObservation(field, clock);
  let pressure: number | null = null;
  if (fresh !== undefined) {
    pressure = 0;
    for (const value of Object.values(fresh.values)) {
      pressure = Math.max(pressure, value);
    }
  }
  return {
    pressure,
    observationAgeDays: Math.max(0, ageDays),
    stale: fresh === undefined,
  };
}

/** Crop-damage complaint descriptor for a high fresh observation. */
export function wildlifeCropDamageComplaint(
  field: FieldState,
  clock: SimClock,
): {
  readonly kind: 'crop_damage';
  readonly fieldId: string;
  readonly pressure: number;
} | null {
  if (!Number.isFinite(field.acres)) return null;
  const pressure = observedWildlifePressure(field, clock);
  return pressure >= 0.55
    ? { kind: 'crop_damage', fieldId: field.id, pressure }
    : null;
}

/** Result of a wildlife action. */
export type WildlifeResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly costCents: number;
      readonly data?: Readonly<Record<string, number | boolean>>;
    }
  | { readonly ok: false; readonly code: string };

/** Buys and records one wildlife control on a field. */
export function installWildlifeControl(
  state: FarmState,
  fieldId: string,
  controlId: WildlifeControlId,
  clock: SimClock,
): WildlifeResult {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  const profile = WILDLIFE_CONTROLS[controlId];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const controls = (field.wildlife?.controls ?? []).filter(
    (control) => controlEfficacy(control, clock) > 0,
  );
  if (controls.length >= MAX_WILDLIFE_CONTROLS_PER_FIELD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.costCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const control: WildlifeControlRecord = {
    id: `WC-${clock.yearIndex}-${clock.day}-${controls.length + 1}`,
    controlId,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Wildlife control: ${profile.name}`,
    [
      {
        accountId: 'crop_protection',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    wildlife: {
      controls: [...controls, control],
      observations: field.wildlife?.observations ?? [],
    },
  };
  const decision = wildlifeTreatmentDecision(
    profile,
    observedWildlifePressure(field, clock),
  );
  return {
    ok: true,
    costCents,
    state: {
      ...state,
      fields,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      economicThreshold: decision.economicThreshold,
      preventableLossCentsPerAcre: decision.preventableLossCentsPerAcre,
      netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
      economicPayback: decision.treat,
    },
  };
}

/** Appends a bounded scouting record and creates the field wildlife seam. */
export function recordWildlifeObservation(
  state: FarmState,
  fieldId: string,
  values: Readonly<Record<string, number>>,
  clock: SimClock,
):
  | { readonly ok: true; readonly state: FarmState }
  | { readonly ok: false; readonly code: string } {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (Object.keys(values).some((key) => !isWildlifeId(key))) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  const observations = (field.wildlife?.observations ?? []).filter(
    (record) =>
      (clock.yearIndex - record.yearIndex) * 365 + clock.day - record.day <=
      WILDLIFE_OBSERVATION_MAX_AGE_DAYS,
  );
  if (observations.length >= MAX_WILDLIFE_OBSERVATIONS_PER_FIELD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const record: WildlifeObservationRecord = {
    id: `WS-${clock.yearIndex}-${clock.day}-${observations.length + 1}`,
    yearIndex: clock.yearIndex,
    day: clock.day,
    values,
  };
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    wildlife: {
      controls: field.wildlife?.controls ?? [],
      observations: [...observations, record],
    },
  };
  return { ok: true, state: { ...state, fields } };
}

/** Agent-visible wildlife alerts; empty when no field has a wildlife seam. */
export function wildlifeAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    requires?: string;
  }[] = [];
  for (const field of state.fields) {
    if (field.wildlife === undefined) continue;
    const observation = freshWildlifeObservation(field, state.clock);
    if (observation === undefined) continue;
    const pressure = observedWildlifePressure(field, state.clock);
    if (pressure < 0.3) continue;
    const species = Object.entries(observation.values).sort(
      (left, right) => right[1] - left[1],
    )[0];
    const controlsInstalled = field.wildlife.controls.length > 0;
    const enablingTool = controlsInstalled
      ? 'scout_wildlife'
      : 'install_wildlife_control';
    alerts.push({
      id: `wildlife:${field.id}`,
      kind: 'event',
      message: `Wildlife pressure ${Math.round(pressure * 100)}% on ${field.id}${species === undefined ? '' : ` (${species[0]})`}; use ${enablingTool}`,
      severity: pressure >= 0.55 ? 'high' : 'medium',
    });
    const complaint = wildlifeCropDamageComplaint(field, state.clock);
    if (complaint !== null) {
      alerts.push({
        id: `wildlife:${field.id}:crop_damage`,
        kind: 'event',
        message: `Observed wildlife pressure ${Math.round(complaint.pressure * 100)}% is damaging neighbouring crops; file a crop_damage complaint with file_complaint`,
        severity: 'high',
        requires: 'file_complaint',
      });
    }
  }
  return alerts;
}
