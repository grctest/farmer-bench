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
import { pestStressSensitivity } from './pests.ts';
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
    // Sunflower bird loss is the separate mature-stand exposure channel
    // (`birdDamagePctForExposure`), so sunflower is not also a seeded crow
    // host and the two models never double-count the same crop.
    crops: ['corn', 'corn_early', 'soybean'],
    peakDay: 200,
    spreadDays: 100,
    // The seasonal band is zero before day 100, so the published window
    // starts where the band does: the band support is 100..260.
    vulnerableFromDay: 100,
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

/** Upper bound on retained expired controls per field. Purpose: an expired
 * control stays readable after a reinstall retires it, without unbounded
 * growth. Owner: this module; Sync: `installWildlifeControl`. */
export const MAX_WILDLIFE_CONTROL_HISTORY_PER_FIELD = 16;

/** Last run day a species' seasonal band actually reaches, clipped to its
 * vulnerable window. Purpose: `peakDay + spreadDays` is a pre-clip band, so
 * publishing the clipped end keeps the season descriptor honest. */
export function wildlifeBandEndDay(profile: {
  readonly peakDay: number;
  readonly spreadDays: number;
  readonly vulnerableFromDay: number;
  readonly vulnerableToDay: number;
}): number {
  return Math.min(
    profile.vulnerableToDay,
    profile.peakDay + profile.spreadDays,
  );
}

/** First run day a species' seasonal band actually reaches, clipped to its
 * vulnerable window. */
export function wildlifeBandStartDay(profile: {
  readonly peakDay: number;
  readonly spreadDays: number;
  readonly vulnerableFromDay: number;
  readonly vulnerableToDay: number;
}): number {
  return Math.max(
    profile.vulnerableFromDay,
    profile.peakDay - profile.spreadDays,
  );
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
  scare_cannon: {
    id: 'scare_cannon',
    name: 'Propane scare cannon',
    targetIds: ['crow', 'deer'],
    costCentsPerAcre: 650,
    efficacy: 0.4,
    persistenceDays: 45,
    habituationPerDay: 0.008,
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
  rabbit_fence: {
    id: 'rabbit_fence',
    name: 'Rabbit exclusion fencing',
    targetIds: ['rabbit'],
    costCentsPerAcre: 3200,
    efficacy: 0.72,
    persistenceDays: 240,
    habituationPerDay: 0.0005,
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

/** Seasonal band weight for one run day, shared by `wildlifePressure` and the
 * season-loss arithmetic so advice prices the band the damage path applies. */
function wildlifeSeasonalBand(
  profile: {
    readonly peakDay: number;
    readonly spreadDays: number;
    readonly vulnerableFromDay: number;
    readonly vulnerableToDay: number;
  },
  day: number,
): number {
  if (day < profile.vulnerableFromDay || day > profile.vulnerableToDay) {
    return 0;
  }
  return Math.max(0, 1 - Math.abs(day - profile.peakDay) / profile.spreadDays);
}

/** True when a species' seasonal band is actually positive on a run day.
 * Purpose: a published window can extend past the band's support (vole's
 * window spans the year while its band stops at day 149), so "in season" must
 * read the same band `wildlifePressure` multiplies by. Owner: this module;
 * Sync: `wildlifeSeasonalBand` and `wildlifePressure`. */
export function wildlifeInSeasonOnDay(speciesId: string, day: number): boolean {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  return profile !== undefined && wildlifeSeasonalBand(profile, day) > 0;
}

/** Exposure days one species is actually vulnerable on: the count of run days
 * in its published window where the seasonal band is non-zero. */
export function wildlifeExposureDaysForSpecies(speciesId: string): number {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  if (profile === undefined) return 1;
  let days = 0;
  for (
    let day = profile.vulnerableFromDay;
    day <= profile.vulnerableToDay;
    day += 1
  ) {
    if (wildlifeSeasonalBand(profile, day) > 0) days += 1;
  }
  return Math.max(1, days);
}

/** Sum of the seasonal band over a species' vulnerable window: the days-
 * equivalent of full-pressure exposure the season averages over. */
function wildlifeBandDaySum(
  profile: (typeof WILDLIFE_PROFILES)[WildlifeId],
): number {
  let sum = 0;
  for (
    let day = profile.vulnerableFromDay;
    day <= profile.vulnerableToDay;
    day += 1
  ) {
    sum += wildlifeSeasonalBand(profile, day);
  }
  return sum;
}

/** A full simulated year, the denominator `seasonQualityIndex` averages the
 * daily pest quality over before it applies the crop's pest exponent. */
const WILDLIFE_SEASON_DAYS = 365;

/** Season-averaged daily pest-quality deficit one species causes at a constant
 * pressure. Purpose: mirrors `wildlifeDamageBreakdown` (pressure x damage per
 * animal-day, capped at `MAX_WILDLIFE_DAMAGE_SHARE`) averaged over the season,
 * so the payback guard and the settled yield channel agree. Owner: this module;
 * Sync: `wildlifeDamageBreakdown` and `seasonQualityIndex`. */
function wildlifeMeanDailyDeficit(speciesId: string, pressure: number): number {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  if (profile === undefined) return 0;
  const bounded = Math.max(0, Math.min(1, pressure));
  return (
    (bounded * profile.damagePerAnimalDay * wildlifeBandDaySum(profile)) /
    WILDLIFE_SEASON_DAYS
  );
}

/** Season yield share a species removes at a constant pressure, through the
 * same mean-quality-then-exponent channel `seasonQualityIndex` settles. */
export function wildlifeSeasonLossShare(
  speciesId: string,
  pressure: number,
  cropId?: string,
): number {
  const deficit = Math.min(
    MAX_WILDLIFE_DAMAGE_SHARE,
    wildlifeMeanDailyDeficit(speciesId, pressure),
  );
  const sensitivity = pestStressSensitivity(cropId);
  return 1 - (1 - deficit) ** sensitivity;
}

/** Season yield share a control recovers for one species at a constant
 * pressure: untreated minus treated quality raised to the crop's pest weight. */
export function wildlifeProtectedSeasonShare(input: {
  readonly speciesId: string;
  readonly pressure: number;
  readonly efficacy: number;
  readonly cropId?: string;
}): number {
  const deficit = Math.min(
    MAX_WILDLIFE_DAMAGE_SHARE,
    wildlifeMeanDailyDeficit(input.speciesId, input.pressure),
  );
  const remaining = deficit * (1 - Math.max(0, Math.min(1, input.efficacy)));
  const sensitivity = pestStressSensitivity(input.cropId);
  return Math.max(
    0,
    (1 - remaining) ** sensitivity - (1 - deficit) ** sensitivity,
  );
}

/** Single authority for the pressure where one species' preventable season
 * loss repays a control. An omitted control resolves to the cheapest one
 * targeting the species. Values above 1 mean the control cannot repay at any
 * attainable pressure and are still scaled by crop value so the crop ranking
 * stays monotone. */
export function economicThresholdForSpecies(
  speciesId: string,
  control?: (typeof WILDLIFE_CONTROLS)[WildlifeControlId],
  cropValueCentsPerAcre: number = WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
  cropId?: string,
): number {
  const profile = WILDLIFE_PROFILES[speciesId as WildlifeId];
  if (profile === undefined) return 1;
  const chosen = control ?? cheapestControlForSpecies(speciesId);
  const cost = Math.max(0, chosen?.costCentsPerAcre ?? 0);
  const efficacy = Math.max(0, Math.min(1, chosen?.efficacy ?? 1));
  if (cost <= 0) return 0;
  if (!(cropValueCentsPerAcre > 0) || !(efficacy > 0)) return 1;
  const required = cost / cropValueCentsPerAcre;
  const share = (pressure: number): number =>
    wildlifeProtectedSeasonShare({
      speciesId,
      pressure,
      efficacy,
      cropId,
    });
  if (share(1) >= required) {
    let low = 0;
    let high = 1;
    for (let step = 0; step < 60; step += 1) {
      const mid = (low + high) / 2;
      if (share(mid) >= required) high = mid;
      else low = mid;
    }
    return Math.round(high * 1000) / 1000;
  }
  // Unattainable inside 0..1: extrapolate the p=0 slope
  // (sensitivity x deficit-per-pressure x efficacy) so the published threshold
  // stays proportional to control cost and crop value.
  const slope =
    pestStressSensitivity(cropId) *
    wildlifeMeanDailyDeficit(speciesId, 1) *
    efficacy;
  if (!(slope > 0)) return 1;
  return Math.round((required / slope) * 1000) / 1000;
}

/** Economic threshold and payback for one vertebrate control on a field.
 * When per-species observations are supplied only the control's targets count;
 * a bare number remains supported for legacy callers. Supplying acres adds
 * whole-field loss/benefit totals beside the per-acre figures. Supplying the
 * crop id prices through that crop's pest-stress exponent. */
export function wildlifeTreatmentDecision(
  control: (typeof WILDLIFE_CONTROLS)[WildlifeControlId],
  observedPressure: number,
  cropValueCentsPerAcre: number = WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
  observations?: Readonly<Record<string, number>>,
  acres?: number,
  cropId?: string,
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
  const efficacy = Math.max(0, Math.min(1, control.efficacy));
  let untreatedDeficit = 0;
  let treatedDeficit = 0;
  for (const id of targets) {
    // A partial observation map must not price a missing species at the
    // highest observed target: only species actually observed count.
    const pressure =
      observations === undefined ? observedPressure : (observations[id] ?? 0);
    const deficit = wildlifeMeanDailyDeficit(id, pressure);
    untreatedDeficit += deficit;
    treatedDeficit += deficit * (1 - efficacy);
  }
  const boundedUntreated = Math.min(
    MAX_WILDLIFE_DAMAGE_SHARE,
    untreatedDeficit,
  );
  const boundedTreated = Math.min(MAX_WILDLIFE_DAMAGE_SHARE, treatedDeficit);
  const sensitivity = pestStressSensitivity(cropId);
  const protectedShare = Math.max(
    0,
    (1 - boundedTreated) ** sensitivity - (1 - boundedUntreated) ** sensitivity,
  );
  const economicThreshold = Math.max(
    0,
    ...targets.map((id) =>
      economicThresholdForSpecies(id, control, cropValueCentsPerAcre, cropId),
    ),
  );
  const preventableLossCentsPerAcre = Math.round(
    cropValueCentsPerAcre * protectedShare,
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
 * and grade that no caller label can restore. This is the separate generic
 * bird-exposure channel, not the seeded `crow` pressure: sunflower is not a
 * `WILDLIFE_PROFILES.crow` host, so the two models never double-count it.
 * Owner: wildlife; Sync: percent 0..BIRD_DAMAGE_MAX_PCT, netting keeps the
 * profile efficacy share of control.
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

/** Shared breakdown arithmetic for a per-species pressure map. Owner: this
 * module; Sync: `wildlifeDamageBreakdown` (hidden settlement) and
 * `wildlifeObservedDamageBreakdown` (advisory, from a fresh sighting). */
function wildlifeDamageBreakdownFromPressures(
  field: FieldState,
  clock: SimClock,
  pressure: Readonly<Record<string, number>>,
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

/** Settlement breakdown of the wildlife yield factor (hidden seeded pressure).
 * Purpose: the yield channel and the per-species attribution the settlement
 * applies. Owner: this module; Sync: `wildlifeFieldFactor`. */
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
  return wildlifeDamageBreakdownFromPressures(
    field,
    clock,
    wildlifePressure(seed, clock, field),
    policy,
  );
}

/** Advisory breakdown derived from the latest fresh scouting sighting, never
 * from the hidden draw. Purpose: status reads and the field observation may
 * show attributable damage without leaking the seeded pressure; an empty
 * breakdown (factor 1) means there is no fresh sighting to price. Owner: this
 * module; Sync: `freshWildlifeObservation`. */
export function wildlifeObservedDamageBreakdown(
  field: FieldState,
  clock: SimClock,
): {
  readonly factor: number;
  readonly totalDamageShare: number;
  readonly species: readonly WildlifeDamageShareView[];
} {
  const observation = freshWildlifeObservation(field, clock);
  if (observation === undefined) {
    return { factor: 1, totalDamageShare: 0, species: [] };
  }
  return wildlifeDamageBreakdownFromPressures(field, clock, observation.values);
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
  const storedControls = field.wildlife?.controls ?? [];
  const controls = storedControls.filter(
    (control) => controlEfficacy(control, clock) > 0,
  );
  const retiredControls = storedControls.filter(
    (control) => controlEfficacy(control, clock) <= 0,
  );
  const controlHistory = [
    ...(field.wildlife?.controlHistory ?? []),
    ...retiredControls,
  ].slice(-MAX_WILDLIFE_CONTROL_HISTORY_PER_FIELD);
  if (controls.some((control) => control.controlId === controlId)) {
    return {
      ok: false,
      code: 'DUPLICATE_CONTROL',
      data: {
        enablingTool: 'get_wildlife_status',
        activeControlId: controlId,
      },
    };
  }
  if (controls.length >= MAX_WILDLIFE_CONTROLS_PER_FIELD) {
    return {
      ok: false,
      code: 'RECORD_CAP_EXCEEDED',
      data: {
        enablingTool: 'get_wildlife_status',
        activeControls: controls.length,
        maxControlsPerField: MAX_WILDLIFE_CONTROLS_PER_FIELD,
      },
    };
  }
  const costCents = Math.max(
    1,
    Math.round(field.acres * profile.costCentsPerAcre),
  );
  if (state.finance.cashCents < costCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: costCents,
        cashCents: state.finance.cashCents,
      },
    };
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
          field.cropStand?.cropId,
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
  const taken = state.fields.flatMap((candidate) => [
    ...(candidate.wildlife?.controls ?? []),
    ...(candidate.wildlife?.controlHistory ?? []),
  ]);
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
      ...(controlHistory.length > 0
        ? { controlHistory }
        : field.wildlife?.controlHistory === undefined
          ? {}
          : { controlHistory: field.wildlife.controlHistory }),
      ...(field.wildlife?.strictDamageGate === true
        ? { strictDamageGate: true }
        : {}),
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
      ...(retiredControls.length > 0
        ? {
            retiredControls: retiredControls.map((retired) => ({
              ...wildlifeControlStatus(retired, clock),
              expired: true,
            })),
            controlHistoryRetained: controlHistory.length,
          }
        : {}),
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
  options: { readonly allowZero?: boolean } = {},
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
    options.allowZero !== true &&
    Object.values(values).every((value) => value === 0)
  ) {
    // A scout that observed no animals outside an in-season host window is a
    // fee-free no-op on any field, seamed or not: the caller must not treat
    // this as a recorded observation (or charge for it), so an out-of-season
    // draw cannot bill an existing seam. An in-season host scout passes
    // `allowZero` so seam activation never depends on whether the noisy draw
    // happened to round to zero.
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
      ...(field.wildlife?.controlHistory === undefined
        ? {}
        : { controlHistory: field.wildlife.controlHistory }),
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
    if (observation === undefined) {
      // A seamed field with a stale sighting keeps settling hidden damage, so
      // nudge a re-scout while a host species is in season. The alert carries
      // no pressure value and never triggers a community complaint.
      const hasStaleSighting = (field.wildlife.observations ?? []).length > 0;
      const inSeason = WILDLIFE_IDS.some((id) =>
        wildlifeVulnerableOnDay(id, field, state.clock),
      );
      if (hasStaleSighting && inSeason) {
        alerts.push({
          id: `wildlife:${field.id}:rescout`,
          kind: 'event',
          message: `Wildlife sighting on ${field.id} is stale; use scout_wildlife to refresh pressure`,
          severity: 'low',
          enablingTool: 'scout_wildlife',
        });
      }
      continue;
    }
    const pressure = observedWildlifePressure(field, state.clock);
    if (pressure < 0.3) continue;
    const species = Object.entries(observation.values).sort(
      (left, right) => right[1] - left[1],
    )[0];
    // Coverage is per species: an active control aimed at another animal
    // (a vole bait, say) never means the driving species is protected.
    const speciesId = species?.[0];
    const covered = field.wildlife.controls.some((control) => {
      const controlProfile =
        WILDLIFE_CONTROLS[control.controlId as WildlifeControlId];
      return (
        controlProfile !== undefined &&
        speciesId !== undefined &&
        (controlProfile.targetIds as readonly string[]).includes(speciesId) &&
        controlEfficacy(control, state.clock) > 0
      );
    });
    const enablingTool = covered
      ? 'scout_wildlife'
      : 'install_wildlife_control';
    const threshold =
      speciesId === undefined
        ? null
        : economicThresholdForSpecies(
            speciesId,
            undefined,
            WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
            field.cropStand?.cropId,
          );
    const activeControls = field.wildlife.controls.filter(
      (control) => controlEfficacy(control, state.clock) > 0,
    ).length;
    alerts.push({
      id: `wildlife:${field.id}`,
      kind: 'event',
      message: [
        `Wildlife pressure ${Math.round(pressure * 100)}% on ${field.id}${species === undefined ? '' : ` (${species[0]})`}`,
        threshold === null
          ? null
          : `economic threshold ${Math.round(threshold * 100)}%`,
        `active controls ${activeControls}`,
        `use ${enablingTool}`,
      ]
        .filter((part): part is string => part !== null)
        .join('; '),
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
