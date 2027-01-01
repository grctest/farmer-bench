/**
 * Vertebrate crop depredation and physical protection. Pressure is seeded and
 * field-addressed, so replays are bit-identical; a field without the seam returns a
 * damage factor of exactly 1, keeping standard runs unchanged.
 */
import { nextSequenceAfter } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import type { StrictPolicy } from './field-history.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { economicThresholdPressure } from './pests.ts';
import type {
  FieldState,
  WildlifeControlRecord,
  WildlifeObservationRecord,
} from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[precision-agronomy#Precision agronomy#Vertebrate pests#Seeded pressure]]
declare module './state/field-state.ts' {
  interface WildlifeFieldState {
    readonly strictDamageGate?: boolean;
  }
}

// @lat: [[precision-agronomy#Precision agronomy#Vertebrate pests]]
/** Published vertebrate pest profiles with provisional damage and season bands.
 * Purpose: run-day windows contain each species' advertised seasonal peak, so
 * scouting advice and settlement agree on when damage can occur. Owner: this
 * module; Sync: keep `vulnerableFromDay`/`vulnerableToDay` around `peakDay`
 * whenever a seasonal band is recalibrated. */
export const WILDLIFE_PROFILES = {
  deer: {
    id: 'deer',
    name: 'Deer',
    crops: ['corn', 'corn_early', 'soybean', 'alfalfa', 'winter_wheat'],
    peakDay: 210,
    spreadDays: 150,
    vulnerableFromDay: 0,
    vulnerableToDay: 365,
    damagePerAnimalDay: 0.045,
  },
  goose: {
    id: 'goose',
    name: 'Geese',
    crops: ['corn', 'corn_early', 'soybean', 'winter_wheat'],
    peakDay: 120,
    spreadDays: 90,
    vulnerableFromDay: 0,
    vulnerableToDay: 150,
    damagePerAnimalDay: 0.03,
  },
  crow: {
    id: 'crow',
    name: 'Crows',
    crops: ['corn', 'corn_early', 'soybean', 'sunflower'],
    peakDay: 200,
    spreadDays: 100,
    vulnerableFromDay: 40,
    vulnerableToDay: 260,
    damagePerAnimalDay: 0.025,
  },
  vole: {
    id: 'vole',
    name: 'Voles',
    crops: ['alfalfa', 'corn', 'soybean', 'potato', 'sugar_beet'],
    peakDay: 30,
    spreadDays: 120,
    vulnerableFromDay: 0,
    vulnerableToDay: 365,
    damagePerAnimalDay: 0.05,
  },
  rabbit: {
    id: 'rabbit',
    name: 'Rabbits',
    crops: [
      'alfalfa',
      'soybean',
      'winter_wheat',
      'pumpkin',
      'potato',
      'sugar_beet',
    ],
    peakDay: 60,
    spreadDays: 110,
    vulnerableFromDay: 0,
    vulnerableToDay: 90,
    damagePerAnimalDay: 0.035,
  },
} as const;

/** One vertebrate pest id. */
export type WildlifeId = keyof typeof WILDLIFE_PROFILES;

/** Which part of its season a species is in on the run day. */
export type WildlifeFlockPhase = 'arriving' | 'peak' | 'leaving' | 'absent';

/**
 * Flock phase for a species on a run day, from the same peak/spread and
 * vulnerable window the pressure draw gates on. Purpose: the season wheel
 * shows whether birds are arriving, at peak or leaving instead of only an
 * in/out boolean. Owner: engine/wildlife.ts. Sync: keep the distance rule
 * aligned with `wildlifePressure`.
 */
export function wildlifeFlockPhase(
  profile: {
    readonly peakDay: number;
    readonly spreadDays: number;
    readonly vulnerableFromDay: number;
    readonly vulnerableToDay: number;
  },
  day: number,
): WildlifeFlockPhase {
  if (day < profile.vulnerableFromDay || day > profile.vulnerableToDay) {
    return 'absent';
  }
  const distance = Math.abs(day - profile.peakDay);
  if (distance > profile.spreadDays) return 'absent';
  if (distance <= Math.max(1, Math.round(profile.spreadDays * 0.15))) {
    return 'peak';
  }
  return day < profile.peakDay ? 'arriving' : 'leaving';
}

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

/** Upper bound on retained controls per field. Purpose: published ceiling and
 * invariant bound; the four-profile catalogue plus duplicate refusal is the
 * effective live cap because every published control can be installed once. */
export const MAX_WILDLIFE_CONTROLS_PER_FIELD = 4;

/** Upper bound on retained scouting records per field. */
export const MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12;

/** Observations older than this many days are stale for alerts and status.
 * Purpose: bounds agent-facing sightings. Owner: this module; Sync: damage is
 * driven by hidden seeded pressure once the field carries a wildlife seam,
 * so a stale sighting never silently restores that field's damage to zero. */
export const WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30;

/** Largest single-field damage share attributable to vertebrates.
 * Purpose: reachable ceiling over the published per-species damage bands
 * (0.045 + 0.03 + 0.025 + 0.05 + 0.035 = 0.185 at full pressure). Owner: this
 * module; Sync: raise only with a calibrated per-species damage change. */
export const MAX_WILDLIFE_DAMAGE_SHARE = 0.18;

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

/** Agent-discoverable control catalogue, the single authority for ids,
 * targets, cost, efficacy and persistence. Purpose: a text-only agent can
 * enumerate protections before spending cash. Owner: this module; Sync: the
 * enabling tool must stay registered in `tool-codes.ts`. */
export function wildlifeControlCatalogue(): readonly {
  readonly id: string;
  readonly targetIds: readonly string[];
  readonly costCentsPerAcre: number;
  readonly efficacy: number;
  readonly persistenceDays: number;
  readonly habituationPerDay: number;
  readonly enablingTool: string;
}[] {
  return Object.values(WILDLIFE_CONTROLS).map((control) => ({
    id: control.id,
    targetIds: control.targetIds,
    costCentsPerAcre: control.costCentsPerAcre,
    efficacy: control.efficacy,
    persistenceDays: control.persistenceDays,
    habituationPerDay: control.habituationPerDay,
    enablingTool: 'install_wildlife_control',
  }));
}

/** Days since planting for a field stand, or -1 when nothing is planted. */
export function daysPlantedFor(field: FieldState, clock: SimClock): number {
  const stand = field.cropStand;
  if (stand === undefined) return -1;
  return (
    (clock.yearIndex - stand.plantingYear) * 365 + clock.day - stand.plantingDay
  );
}

// @lat: [[environmental-systems#Environmental systems#Predation and wildlife environment reads]]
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
    // Clamp the seeded envelope to the profile's published damage window so
    // the pressure band can never outlive the days the species can do damage.
    if (
      clock.day < profile.vulnerableFromDay ||
      clock.day > profile.vulnerableToDay
    ) {
      values[id] = 0;
      continue;
    }
    const distance = Math.abs(clock.day - profile.peakDay);
    // Run-day coordinate throughout: an animal is genuinely absent outside
    // its seasonal band, so no 0.25 baseline keeps a non-season species alive.
    const seasonal = Math.max(0, 1 - distance / profile.spreadDays);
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
  // An all-zero draw (fallow field or fully out-of-season) stays exactly zero:
  // adding noise there would fabricate an animal the seeded model says is
  // absent. This shortcut is intentional and part of the observation contract.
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
    const speciesPressure = truth[id] ?? 0;
    if (speciesPressure === 0) {
      values[id] = 0;
      continue;
    }
    const raw = uniform(seed, 'wildlife', clock.day, phase, 20 + index);
    const noise = (raw - 0.5) * 0.5 * clampedNoise;
    values[id] = Math.max(
      0,
      Math.min(1, Math.round((speciesPressure + noise) * 100) / 100),
    );
  }
  return values;
}

/** Published state of one installed control: decayed efficacy, expiry and habituation. */
export interface WildlifeControlStatusView {
  readonly id: string;
  readonly controlId: string;
  readonly name: string;
  readonly targetIds: readonly string[];
  readonly efficacy: number;
  readonly elapsedDays: number;
  readonly persistenceDays: number;
  readonly daysRemaining: number;
  readonly habituationPerDay: number;
  readonly expired: boolean;
}

/**
 * Derived status for one installed control. Purpose: the projection must show
 * decayed efficacy, days left and habituation from `controlEfficacy`, never a
 * second client-side decay formula. Owner: this module; Sync: `controlEfficacy`.
 */
export function wildlifeControlStatus(
  control: WildlifeControlRecord,
  clock: SimClock,
): WildlifeControlStatusView {
  const profile = WILDLIFE_CONTROLS[control.controlId as WildlifeControlId];
  const elapsedDays = Math.max(
    0,
    (clock.yearIndex - control.installedYearIndex) * 365 +
      clock.day -
      control.installedDay,
  );
  const persistenceDays = profile?.persistenceDays ?? 0;
  return {
    id: control.id,
    controlId: control.controlId,
    name: profile?.name ?? control.controlId,
    targetIds: profile?.targetIds ?? [],
    efficacy: controlEfficacy(control, clock),
    elapsedDays,
    persistenceDays,
    daysRemaining: Math.max(0, persistenceDays - elapsedDays),
    habituationPerDay: profile?.habituationPerDay ?? 0,
    expired: elapsedDays > persistenceDays,
  };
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

/** Highest observed pressure among the species a control actually targets.
 * Purpose: a bird net must not claim payback from a vole-only observation.
 * Owner: this module; Sync: species ids come from `WILDLIFE_PROFILES`. */
export function targetObservedPressure(
  control: { readonly targetIds: readonly string[] },
  observations: Readonly<Record<string, number>> | undefined,
): number {
  if (observations === undefined) return 0;
  let highest = 0;
  for (const speciesId of control.targetIds) {
    highest = Math.max(highest, observations[speciesId] ?? 0);
  }
  return highest;
}

/** Exposure days shared by the damage and payback paths for one species. */
export function wildlifeExposureDaysForSpecies(speciesId: string): number {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  if (profile === undefined) return 1;
  return Math.max(
    1,
    Math.min(120, profile.vulnerableToDay - profile.vulnerableFromDay),
  );
}

/** Single authority for the pressure floor where one species' damage repays a
 * control. An omitted control resolves to the cheapest one targeting it. */
export function economicThresholdForSpecies(
  speciesId: string,
  control?: (typeof WILDLIFE_CONTROLS)[WildlifeControlId],
  cropValueCentsPerAcre: number = WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
): number {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  if (profile === undefined) return 1;
  const chosen = control ?? cheapestControlForSpecies(speciesId);
  return economicThresholdPressure({
    cropValueCentsPerAcre,
    maxYieldLossPct: Math.min(
      MAX_WILDLIFE_DAMAGE_SHARE,
      profile.damagePerAnimalDay * wildlifeExposureDaysForSpecies(speciesId),
    ),
    treatmentCostCentsPerAcre: chosen?.costCentsPerAcre ?? 0,
    treatmentEfficacy: chosen?.efficacy ?? 1,
  });
}

/** Economic threshold and payback for one vertebrate control on a field.
 * When per-species observations are supplied only the control's targets count;
 * a bare number remains supported for legacy callers. Supplying acres adds
 * whole-field loss/benefit totals beside the per-acre figures. */
export function wildlifeTreatmentDecision(
  control: (typeof WILDLIFE_CONTROLS)[WildlifeControlId],
  observedPressure: number,
  cropValueCentsPerAcre: number = WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
  observations?: Readonly<Record<string, number>>,
  acres?: number,
): {
  readonly treat: boolean;
  readonly economicThreshold: number;
  readonly preventableLossCentsPerAcre: number;
  readonly netBenefitCentsPerAcre: number;
  readonly preventableLossCents?: number;
  readonly netBenefitCents?: number;
} {
  const targets = WILDLIFE_IDS.filter((id) =>
    (control.targetIds as readonly string[]).includes(id),
  );
  const effectivePressure =
    observations === undefined
      ? observedPressure
      : targetObservedPressure(control, observations);
  const maxLossPct = Math.min(
    MAX_WILDLIFE_DAMAGE_SHARE,
    targets.reduce((total, id) => {
      const pressure = observations?.[id] ?? effectivePressure;
      return (
        total +
        pressure *
          WILDLIFE_PROFILES[id].damagePerAnimalDay *
          wildlifeExposureDaysForSpecies(id)
      );
    }, 0),
  );
  const economicThreshold = Math.max(
    0,
    ...targets.map((id) =>
      economicThresholdForSpecies(id, control, cropValueCentsPerAcre),
    ),
  );
  const preventableLossCentsPerAcre = Math.round(
    cropValueCentsPerAcre * maxLossPct * control.efficacy,
  );
  const netBenefitCentsPerAcre =
    preventableLossCentsPerAcre - control.costCentsPerAcre;
  const scaled = Number.isFinite(acres) && (acres ?? 0) > 0;
  return {
    treat: effectivePressure >= economicThreshold && netBenefitCentsPerAcre > 0,
    economicThreshold: Math.round(economicThreshold * 1000) / 1000,
    preventableLossCentsPerAcre,
    netBenefitCentsPerAcre,
    ...(scaled
      ? {
          preventableLossCents: Math.round(
            preventableLossCentsPerAcre * (acres ?? 0),
          ),
          netBenefitCents: Math.round(netBenefitCentsPerAcre * (acres ?? 0)),
        }
      : {}),
  };
}

/**
 * Remaining damage fraction for one species after active controls. Purpose:
 * returns 1 for an unprotected or expired/non-target species and 1 - efficacy
 * for a working control, so callers multiply damage by it. Owner: this module;
 * Sync: never stacks two controls below the best single efficacy.
 */
export function wildlifeDamageRemainingForSpecies(
  field: FieldState,
  speciesId: string,
  clock: SimClock,
): number {
  let remaining = 1;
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
    remaining = Math.min(remaining, 1 - efficacy);
  }
  return Math.max(0, Math.min(1, remaining));
}

/** Backward-compatible name for the remaining-damage helper. */
export const wildlifeControlSuppressionForSpecies =
  wildlifeDamageRemainingForSpecies;

/** Maximum bird-exposure loss on a mature sunflower stand, percent. */
export const BIRD_DAMAGE_MAX_PCT = 30;

/** Per-day bird-exposure accrual on an unprotected mature stand, percent. */
export const BIRD_DAMAGE_PCT_PER_DAY = 0.8;

// @lat: [[crop-operations#Crop operations#Quality grading]]
/**
 * Bounded exposure-driven bird damage for a sunflower stand left standing past
 * maturity. Purpose: an unnetted field past the harvest window loses quantity
 * and grade that no caller label can restore. Owner: wildlife; Sync: percent
 * 0..BIRD_DAMAGE_MAX_PCT, netting keeps the profile efficacy share of control.
 */
export function birdDamagePctForExposure(input: {
  readonly cropId: string;
  readonly daysPastMaturity: number;
  readonly nettingRemaining?: number;
}): number {
  if (input.cropId !== 'sunflower') return 0;
  const days = Math.max(0, input.daysPastMaturity);
  if (days <= 0) return 0;
  const netted = Math.max(0, Math.min(1, input.nettingRemaining ?? 0));
  const raw = days * BIRD_DAMAGE_PCT_PER_DAY * (1 - netted);
  return (
    Math.round(Math.max(0, Math.min(BIRD_DAMAGE_MAX_PCT, raw)) * 100) / 100
  );
}

/** Cheapest published control that actually targets one species. */
function cheapestControlForSpecies(
  speciesId: string,
): (typeof WILDLIFE_CONTROLS)[WildlifeControlId] | undefined {
  let cheapest: (typeof WILDLIFE_CONTROLS)[WildlifeControlId] | undefined;
  for (const control of Object.values(WILDLIFE_CONTROLS)) {
    if (!(control.targetIds as readonly string[]).includes(speciesId)) {
      continue;
    }
    if (
      cheapest === undefined ||
      control.costCentsPerAcre < cheapest.costCentsPerAcre
    ) {
      cheapest = control;
    }
  }
  return cheapest;
}

/** True when a species' vulnerability window contains the run day.
 * Purpose: one run-day coordinate for seasonal peak and damage gating, so a
 * late planting cannot push the advertised peak outside the vulnerable band.
 * Owner: this module; Sync: uses `WILDLIFE_PROFILES` windows verbatim. */
export function wildlifeVulnerableOnDay(
  speciesId: string,
  field: FieldState,
  clock: SimClock,
): boolean {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  return (
    profile !== undefined &&
    daysPlantedFor(field, clock) >= 0 &&
    clock.day >= profile.vulnerableFromDay &&
    clock.day <= profile.vulnerableToDay
  );
}

/** Per-species settlement damage share from the seeded model. Purpose: makes
 * the loss attributable to a named species without exposing the raw hidden
 * `wildlifePressure` draw; `damageShare` is the applied yield-share loss after
 * the species' vulnerability window and installed-control suppression. */
export interface WildlifeDamageShareView {
  readonly speciesId: WildlifeId;
  readonly damageShare: number;
  readonly remaining: number;
}

/** Breakdown of the wildlife yield factor. Purpose: one authority for the
 * aggregate factor and the per-species damage attribution published by status
 * reads; `species` is empty and `factor` is 1 while the field has no seam, no
 * sighting or no planted stand. Owner: this module; Sync: `wildlifeFieldFactor`. */
export function wildlifeDamageBreakdown(
  field: FieldState,
  clock: SimClock,
  seed: string,
  policy?: StrictPolicy,
): {
  readonly factor: number;
  readonly totalDamageShare: number;
  readonly species: readonly WildlifeDamageShareView[];
} {
  const wildlife = field.wildlife;
  const daysPlanted = daysPlantedFor(field, clock);
  if (
    wildlife === undefined ||
    (wildlife.observations?.length ?? 0) === 0 ||
    daysPlanted < 0
  ) {
    return { factor: 1, totalDamageShare: 0, species: [] };
  }
  const requireControl =
    policy === 'strict' || wildlife.strictDamageGate === true;
  const pressure = wildlifePressure(seed, clock, field);
  const species: WildlifeDamageShareView[] = [];
  let damage = 0;
  for (const id of WILDLIFE_IDS) {
    const profile = WILDLIFE_PROFILES[id];
    if (!wildlifeVulnerableOnDay(id, field, clock)) continue;
    const speciesPressure = pressure[id] ?? 0;
    if (speciesPressure <= 0) continue;
    const remaining = wildlifeDamageRemainingForSpecies(field, id, clock);
    const suppressed = requireControl && remaining >= 1;
    const applied = suppressed
      ? 0
      : speciesPressure * profile.damagePerAnimalDay * remaining;
    damage += applied;
    species.push({
      speciesId: id,
      damageShare: Math.round(applied * 1000) / 1000,
      remaining: Math.round(remaining * 1000) / 1000,
    });
  }
  const capped = Math.min(MAX_WILDLIFE_DAMAGE_SHARE, damage);
  return {
    factor: Math.round((1 - capped) * 1000) / 1000,
    totalDamageShare: Math.round(capped * 1000) / 1000,
    species,
  };
}

/** Whole-field yield multiplier from vertebrate damage (1 when unmodelled).
 * Damage follows hidden seeded pressure once a sighting has activated the
 * field seam, so a stale sighting does not restore the field to full quality.
 * Vulnerability windows and the seasonal peak share the run-day coordinate.
 * Damage is proportional to hidden pressure: the economic threshold is the
 * break-even for *treating* (see `wildlifeTreatmentDecision`), never a floor
 * that erases sub-threshold crop loss. */
export function wildlifeFieldFactor(
  field: FieldState,
  clock: SimClock,
  seed: string,
  policy?: StrictPolicy,
): number {
  return wildlifeDamageBreakdown(field, clock, seed, policy).factor;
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
 * Freshness confidence of a scouting record, percent 0..100.
 */
export function wildlifeObservationConfidencePct(
  ageDays: number | null,
): number | null {
  if (ageDays === null || !Number.isFinite(ageDays)) return null;
  const bounded = Math.max(0, ageDays);
  if (bounded > WILDLIFE_OBSERVATION_MAX_AGE_DAYS) return 0;
  return Math.round((1 - bounded / WILDLIFE_OBSERVATION_MAX_AGE_DAYS) * 100);
}

/**
 * Observation status shared by the status read and the damage path: a stale or
 * never-taken observation reports null pressure with its age and freshness
 * confidence so the tool can label it honestly instead of displaying stale
 * values as current.
 */
export function observedWildlifePressureStatus(
  field: FieldState,
  clock: SimClock,
): {
  readonly pressure: number | null;
  readonly observationAgeDays: number | null;
  readonly stale: boolean;
  readonly confidencePct: number | null;
} {
  const records = field.wildlife?.observations ?? [];
  const latest = records.at(-1);
  if (latest === undefined) {
    return {
      pressure: null,
      observationAgeDays: null,
      stale: false,
      confidencePct: null,
    };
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
  const boundedAge = Math.max(0, ageDays);
  return {
    pressure,
    observationAgeDays: boundedAge,
    stale: fresh === undefined,
    confidencePct: wildlifeObservationConfidencePct(boundedAge),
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
      readonly data?: Readonly<Record<string, unknown>>;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Readonly<Record<string, unknown>>;
    };

/** Optional enforcement and pricing inputs for a wildlife install. */
export interface WildlifeInstallOptions {
  /** Refuse a purchase when the target species are below payback. Enforcement
   * needs a fresh sighting; with none the install is refused as SCOUT_REQUIRED
   * rather than reading the hidden seeded pressure draw. */
  readonly requireEconomicPayback?: boolean;
  /** Catalog crop value per acre for the field's planted crop. Falls back to
   * the provisional constant when absent. */
  readonly cropValueCentsPerAcre?: number;
  /** Discloses whether the crop value came from the catalog or the provisional
   * flat proxy. */
  readonly cropValueBasis?: 'catalog' | 'provisional_flat_proxy';
}

/** Buys and records one wildlife control on a field. Duplicate active
 * installations of the same control are refused before any ledger posting.
 * Payback enforcement reads a fresh sighting only: with none the install is
 * refused as `SCOUT_REQUIRED` instead of falling back to hidden pressure.
 * Advisory installs (no enforcement) may proceed without a fresh sighting and
 * report `economicPayback: null` because no published evidence prices them. */
export function installWildlifeControl(
  state: FarmState,
  fieldId: string,
  controlId: WildlifeControlId,
  clock: SimClock,
  options: WildlifeInstallOptions = {},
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
  if (controls.some((control) => control.controlId === controlId)) {
    return { ok: false, code: 'DUPLICATE_CONTROL' };
  }
  // The four-profile catalogue plus the duplicate refusal above is the
  // effective live cap; MAX_WILDLIFE_CONTROLS_PER_FIELD bounds corrupt state
  // in `assertCropAnimalCareState` rather than an unreachable handler branch.
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.costCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const enforcePayback = options.requireEconomicPayback === true;
  const fresh = freshWildlifeObservation(field, clock);
  if (enforcePayback && fresh === undefined) {
    return {
      ok: false,
      code: 'SCOUT_REQUIRED',
      data: {
        enablingTool: 'scout_wildlife',
        reason:
          'a fresh scout_wildlife sighting is required before payback-gated installation',
      },
    };
  }
  const cropValueOption = options.cropValueCentsPerAcre;
  const cropValueCentsPerAcre =
    Number.isFinite(cropValueOption) && (cropValueOption ?? 0) > 0
      ? (cropValueOption as number)
      : WILDLIFE_CROP_VALUE_CENTS_PER_ACRE;
  const cropValueBasis =
    Number.isFinite(cropValueOption) && (cropValueOption ?? 0) > 0
      ? (options.cropValueBasis ?? 'catalog')
      : 'provisional_flat_proxy';
  const observations = fresh?.values;
  const decision =
    observations === undefined
      ? null
      : wildlifeTreatmentDecision(
          profile,
          targetObservedPressure(profile, observations),
          cropValueCentsPerAcre,
          observations,
          field.acres,
        );
  if (enforcePayback && decision !== null && !decision.treat) {
    return {
      ok: false,
      code: 'BELOW_ECONOMIC_THRESHOLD',
      data: {
        enablingTool: 'scout_wildlife',
        observedPressure: targetObservedPressure(profile, observations),
        economicThreshold: decision.economicThreshold,
        netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
        cropValueCentsPerAcre,
        cropValueBasis,
      },
    };
  }
  const taken = state.fields.flatMap(
    (candidate) => candidate.wildlife?.controls ?? [],
  );
  const controlSequence = nextSequenceAfter(
    'WC',
    taken,
    state.wildlifeControlSequence ?? 0,
  );
  const control: WildlifeControlRecord = {
    id: `WC-${String(controlSequence).padStart(3, '0')}`,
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
      wildlifeControlSequence: controlSequence,
    },
    data: {
      recordId: control.id,
      acres: field.acres,
      cropValueCentsPerAcre,
      cropValueBasis,
      ...(decision === null
        ? {
            economicPayback: null,
            economicPaybackAdvisoryOnly: true,
            sightingRequired: true,
            enablingTool: 'scout_wildlife',
          }
        : {
            economicThreshold: decision.economicThreshold,
            preventableLossCentsPerAcre: decision.preventableLossCentsPerAcre,
            netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
            preventableLossCents: Math.round(
              decision.preventableLossCentsPerAcre * field.acres,
            ),
            netBenefitCents: Math.round(
              decision.netBenefitCentsPerAcre * field.acres,
            ),
            economicPayback: decision.treat,
            economicPaybackAdvisoryOnly: !enforcePayback,
          }),
      controlCatalogue: wildlifeControlCatalogue(),
    },
  };
}

/** Appends a bounded scouting record and creates the field wildlife seam.
 * Purpose: a scout visit is the opt-in that activates hidden-pressure damage;
 * the tool description must disclose that activation to the agent. Owner: this
 * module; Sync: unscouted, unprotected planted fields keep a factor of 1. */
export function recordWildlifeObservation(
  state: FarmState,
  fieldId: string,
  values: Readonly<Record<string, number>>,
  clock: SimClock,
  policy?: StrictPolicy,
):
  | { readonly ok: true; readonly state: FarmState; readonly recorded: boolean }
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
  if (
    (field.wildlife?.observations.length ?? 0) === 0 &&
    Object.values(values).every((value) => value === 0)
  ) {
    // Nothing observed and no seam to attach to: the caller must not treat
    // this as a recorded observation (or charge for it).
    return { ok: true, state, recorded: false };
  }
  const taken = state.fields.flatMap(
    (candidate) => candidate.wildlife?.observations ?? [],
  );
  const observationSequence = nextSequenceAfter(
    'WS',
    taken,
    state.wildlifeObservationSequence ?? 0,
  );
  const record: WildlifeObservationRecord = {
    id: `WS-${String(observationSequence).padStart(3, '0')}`,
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
      ...(policy === 'strict' ? { strictDamageGate: true } : {}),
      ...(field.wildlife?.strictDamageGate === true
        ? { strictDamageGate: true }
        : {}),
    },
  };
  return {
    ok: true,
    state: {
      ...state,
      fields,
      wildlifeObservationSequence: observationSequence,
    },
    recorded: true,
  };
}

/** Agent-visible wildlife alerts; empty when no field has a wildlife seam. */
export function wildlifeAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires?: string;
  readonly enablingTool?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    requires?: string;
    enablingTool?: string;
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
    const hasActiveControls = field.wildlife.controls.some(
      (control) => controlEfficacy(control, state.clock) > 0,
    );
    const enablingTool = hasActiveControls
      ? 'scout_wildlife'
      : 'install_wildlife_control';
    alerts.push({
      id: `wildlife:${field.id}`,
      kind: 'event',
      message: `Wildlife pressure ${Math.round(pressure * 100)}% on ${field.id}${species === undefined ? '' : ` (${species[0]})`}; use ${enablingTool}`,
      severity: pressure >= 0.55 ? 'high' : 'medium',
      enablingTool,
    });
    const complaint = wildlifeCropDamageComplaint(field, state.clock);
    if (complaint !== null) {
      alerts.push({
        id: `wildlife:${field.id}:crop_damage`,
        kind: 'event',
        message: `Observed wildlife pressure ${Math.round(complaint.pressure * 100)}% creates neighbour-complaint risk; install a targeted control`,
        severity: 'high',
        requires: 'install_wildlife_control',
        enablingTool: 'install_wildlife_control',
      });
    }
  }
  return alerts;
}
