/** Models pest pressure, crop risk, and the effects of pest-control actions. */
import { resistanceFactorAfterSpray } from './application-constraints.ts';
import {
  BENEFICIAL_PROFILES,
  isActiveBeneficialRelease,
} from './beneficials.ts';
import { sensitivitiesForCrop } from './phenology.ts';
import type { FarmState, FieldState } from './state/types.ts';
import { NEUTRAL_RELATIVE_HUMIDITY_PCT } from './weather.ts';
export interface PestPressure {
  readonly weeds: number;
  readonly insects: number;
  readonly disease: number;
}

/** Structured pest update exchanged between pests callers. */
export interface PestUpdate {
  readonly untreatedWeedGrowth: number;
  readonly untreatedInsectGrowth: number;
  readonly untreatedDiseaseGrowth: number;
  readonly herbicideEfficacy: number;
  readonly insecticideEfficacy: number;
  readonly fungicideEfficacy: number;
}

export const PEST_PRESSURE_BASIS_POINTS = 10_000;
export const PEST_PRESSURE_CAP_BASIS_POINTS = 10_000;
export const PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS = 2_500;
export const PEST_LOSS_POST_PRESSURE_BASIS_POINTS = 2_500;
export const PEST_SCOUTING_WINDOW_DAYS = 7;

export const PEST_LOSS_BANDS: readonly {
  readonly minConsecutiveDays: number;
  readonly lossShare: number;
}[] = [
  { minConsecutiveDays: 0, lossShare: 0.25 },
  { minConsecutiveDays: 2, lossShare: 0.5 },
  { minConsecutiveDays: 5, lossShare: 0.75 },
  { minConsecutiveDays: 10, lossShare: 1 },
];

export interface PestPressureAccumulator {
  readonly weedsBasisPoints: number;
  readonly insectsBasisPoints: number;
  readonly diseaseBasisPoints: number;
  readonly consecutiveDays: number;
  readonly lossPosted: boolean;
  readonly lastLossDay?: number;
  readonly lastLossAbsoluteDay?: number;
  readonly lossCount?: number;
}

function pestAccrualBasisPoints(growth: number, efficacy: number): number {
  const net = growth * (1 - efficacy);
  if (!Number.isFinite(net)) return 0;
  return Math.max(
    -PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS,
    Math.min(
      PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS,
      Math.round(net * PEST_PRESSURE_BASIS_POINTS),
    ),
  );
}

function pestPressureBasisPoints(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(
    0,
    Math.min(
      PEST_PRESSURE_CAP_BASIS_POINTS,
      Math.round(value * PEST_PRESSURE_BASIS_POINTS),
    ),
  );
}

function pestAddBasisPoints(
  current: number,
  growth: number,
  efficacy: number,
): number {
  return Math.max(
    0,
    Math.min(
      PEST_PRESSURE_CAP_BASIS_POINTS,
      current + pestAccrualBasisPoints(growth, efficacy),
    ),
  );
}

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
/** Advances one bounded day of pest pressure, applying treatment efficacy. */
export function advancePestPressure(
  pressure: PestPressure,
  update: PestUpdate,
): PestPressure {
  const toPressure = (basisPoints: number): number =>
    basisPoints / PEST_PRESSURE_BASIS_POINTS;
  return {
    weeds: toPressure(
      pestAddBasisPoints(
        pestPressureBasisPoints(pressure.weeds),
        update.untreatedWeedGrowth,
        update.herbicideEfficacy,
      ),
    ),
    insects: toPressure(
      pestAddBasisPoints(
        pestPressureBasisPoints(pressure.insects),
        update.untreatedInsectGrowth,
        update.insecticideEfficacy,
      ),
    ),
    disease: toPressure(
      pestAddBasisPoints(
        pestPressureBasisPoints(pressure.disease),
        update.untreatedDiseaseGrowth,
        update.fungicideEfficacy,
      ),
    ),
  };
}

export function createPestPressureAccumulator(): PestPressureAccumulator {
  return {
    weedsBasisPoints: 0,
    insectsBasisPoints: 0,
    diseaseBasisPoints: 0,
    consecutiveDays: 0,
    lossPosted: false,
  };
}

export function pestGraduatedLossShare(consecutiveDays: number): number {
  if (!Number.isFinite(consecutiveDays)) {
    return (PEST_LOSS_BANDS[0] as { readonly lossShare: number }).lossShare;
  }
  let share = (PEST_LOSS_BANDS[0] as { readonly lossShare: number }).lossShare;
  for (const band of PEST_LOSS_BANDS) {
    if (consecutiveDays >= band.minConsecutiveDays) share = band.lossShare;
  }
  return share;
}

export function advancePestPressureAccumulator(
  accumulator: PestPressureAccumulator,
  update: PestUpdate,
  day: { readonly day: number; readonly yearIndex?: number },
): PestPressureAccumulator {
  const weeds = pestAddBasisPoints(
    accumulator.weedsBasisPoints,
    update.untreatedWeedGrowth,
    update.herbicideEfficacy,
  );
  const insects = pestAddBasisPoints(
    accumulator.insectsBasisPoints,
    update.untreatedInsectGrowth,
    update.insecticideEfficacy,
  );
  const disease = pestAddBasisPoints(
    accumulator.diseaseBasisPoints,
    update.untreatedDiseaseGrowth,
    update.fungicideEfficacy,
  );
  const grew =
    weeds > accumulator.weedsBasisPoints ||
    insects > accumulator.insectsBasisPoints ||
    disease > accumulator.diseaseBasisPoints;
  const consecutiveDays = grew ? accumulator.consecutiveDays + 1 : 0;
  const peak = Math.max(weeds, insects, disease);
  const posting =
    peak >= PEST_LOSS_POST_PRESSURE_BASIS_POINTS
      ? {
          lastLossDay: day.day,
          lastLossAbsoluteDay: (day.yearIndex ?? 0) * 365 + day.day,
          lossCount: (accumulator.lossCount ?? 0) + 1,
        }
      : {};
  return {
    weedsBasisPoints: weeds,
    insectsBasisPoints: insects,
    diseaseBasisPoints: disease,
    consecutiveDays,
    lossPosted: accumulator.lossPosted || Object.keys(posting).length > 0,
    ...(Object.keys(posting).length > 0 ? posting : {}),
  };
}

export function pestAccumulatorPressure(
  accumulator: PestPressureAccumulator,
): PestPressure {
  const toPressure = (basisPoints: number): number =>
    Math.max(0, Math.min(1, basisPoints / PEST_PRESSURE_BASIS_POINTS));
  return {
    weeds: toPressure(accumulator.weedsBasisPoints),
    insects: toPressure(accumulator.insectsBasisPoints),
    disease: toPressure(accumulator.diseaseBasisPoints),
  };
}

export function pestPressureIncidentView(
  accumulator: PestPressureAccumulator,
): {
  readonly lossPosted: boolean;
  readonly lastLossDay?: number;
  readonly lastLossAbsoluteDay?: number;
  readonly lossCount: number;
  readonly consecutiveDays: number;
} {
  return {
    lossPosted: accumulator.lossPosted,
    ...(accumulator.lastLossDay === undefined
      ? {}
      : { lastLossDay: accumulator.lastLossDay }),
    ...(accumulator.lastLossAbsoluteDay === undefined
      ? {}
      : { lastLossAbsoluteDay: accumulator.lastLossAbsoluteDay }),
    lossCount: accumulator.lossCount ?? 0,
    consecutiveDays: accumulator.consecutiveDays,
  };
}

export function pestIncidentAdvisory(
  state: FarmState,
  field: FieldState,
): ReturnType<typeof pestPressureIncidentView> {
  const persisted = state.fields.find((candidate) => candidate.id === field.id);
  const history = [
    ...(persisted?.scoutingHistory ?? field.scoutingHistory ?? []),
  ].sort(
    (left, right) =>
      left.yearIndex * 365 + left.day - (right.yearIndex * 365 + right.day),
  );
  let accumulator = createPestPressureAccumulator();
  for (const entry of history) {
    const pressure = Number.isFinite(entry.pressure)
      ? Math.max(0, Math.min(1, entry.pressure))
      : 0;
    accumulator = advancePestPressureAccumulator(
      accumulator,
      {
        untreatedWeedGrowth: pressure,
        untreatedInsectGrowth: pressure,
        untreatedDiseaseGrowth: pressure,
        herbicideEfficacy: 0,
        insecticideEfficacy: 0,
        fungicideEfficacy: 0,
      },
      { day: entry.day, yearIndex: entry.yearIndex },
    );
  }
  return pestPressureIncidentView(accumulator);
}

export function pestScoutingAccumulatedPressure(
  history: readonly {
    readonly yearIndex: number;
    readonly day: number;
    readonly pressure: number;
    /**
     * Per-profile economic decision stored by a paid scout. Its
     * `currentPressure` is the value the treatment decision and settlement
     * price, so the alert reads it in preference to the generic noised
     * observation.
     */
    readonly treatment?: {
      readonly currentPressure?: number;
      readonly profileId?: string;
    } | null;
  }[],
): number {
  let latestAbsoluteDay = -Infinity;
  for (const entry of history) {
    const absoluteDay = entry.yearIndex * 365 + entry.day;
    if (absoluteDay > latestAbsoluteDay) latestAbsoluteDay = absoluteDay;
  }
  if (!Number.isFinite(latestAbsoluteDay)) return 0;
  let peak = 0;
  for (const entry of history) {
    const absoluteDay = entry.yearIndex * 365 + entry.day;
    if (latestAbsoluteDay - absoluteDay > PEST_SCOUTING_WINDOW_DAYS) continue;
    const recorded = entry.treatment?.currentPressure;
    const pressure =
      typeof recorded === 'number' && Number.isFinite(recorded)
        ? recorded
        : entry.pressure;
    if (Number.isFinite(pressure)) {
      peak = Math.max(peak, Math.max(0, Math.min(1, pressure)));
    }
  }
  return (
    Math.round(peak * PEST_PRESSURE_BASIS_POINTS) / PEST_PRESSURE_BASIS_POINTS
  );
}

/**
 * Scouting pressure split by guild so a disease read never drives a weed or
 * insect threshold (and vice versa). A record whose treatment names a profile
 * is attributed to that profile's guild; otherwise its `focus` decides which
 * guild(s) it covers. Purpose: alert and status economics decide from the
 * guild's own pressure rather than the field-wide maximum.
 */
export function pestScoutingPressureComponents(
  history: readonly {
    readonly yearIndex: number;
    readonly day: number;
    readonly pressure: number;
    readonly focus?: string;
    /** Per-guild noised observation stored by a scout, when present. */
    readonly guildPressure?: {
      readonly weeds?: number;
      readonly insects?: number;
      readonly disease?: number;
    };
    readonly treatment?: {
      readonly profileId: string;
      readonly currentPressure?: number;
    } | null;
  }[],
): {
  readonly weeds: number;
  readonly insects: number;
  readonly disease: number;
} {
  const covers = (
    entry: (typeof history)[number],
    kind: 'weed' | 'insect' | 'disease',
  ): boolean => {
    const profileId = entry.treatment?.profileId;
    if (profileId !== undefined) {
      const profile = PEST_PROFILES[profileId];
      if (profile !== undefined) return profile.kind === kind;
    }
    if (entry.focus === 'weed') return kind === 'weed';
    if (entry.focus === 'pest') return kind === 'insect' || kind === 'disease';
    if (
      entry.focus === 'nutrient' ||
      entry.focus === 'moisture' ||
      entry.focus === 'stand'
    ) {
      return false;
    }
    return true;
  };
  const keyFor = (kind: 'weed' | 'insect' | 'disease') =>
    kind === 'weed' ? 'weeds' : kind === 'insect' ? 'insects' : 'disease';
  const pressureFor = (
    entry: (typeof history)[number],
    kind: 'weed' | 'insect' | 'disease',
  ): number | undefined => {
    const vector = entry.guildPressure;
    if (vector !== undefined) {
      const observed = vector[keyFor(kind)];
      if (typeof observed === 'number' && Number.isFinite(observed)) {
        return observed;
      }
    }
    const recorded = entry.treatment?.currentPressure;
    const pressure =
      typeof recorded === 'number' && Number.isFinite(recorded)
        ? recorded
        : entry.pressure;
    return typeof pressure === 'number' && Number.isFinite(pressure)
      ? pressure
      : undefined;
  };
  let latestAbsoluteDay = -Infinity;
  for (const entry of history) {
    const absoluteDay = entry.yearIndex * 365 + entry.day;
    if (absoluteDay > latestAbsoluteDay) latestAbsoluteDay = absoluteDay;
  }
  const peak = { weeds: 0, insects: 0, disease: 0 };
  if (Number.isFinite(latestAbsoluteDay)) {
    for (const entry of history) {
      const absoluteDay = entry.yearIndex * 365 + entry.day;
      if (latestAbsoluteDay - absoluteDay > PEST_SCOUTING_WINDOW_DAYS) {
        continue;
      }
      for (const kind of ['weed', 'insect', 'disease'] as const) {
        if (!covers(entry, kind)) continue;
        const pressure = pressureFor(entry, kind);
        if (pressure === undefined) continue;
        peak[keyFor(kind)] = Math.max(
          peak[keyFor(kind)],
          Math.max(0, Math.min(1, pressure)),
        );
      }
    }
  }
  const round = (value: number) =>
    Math.round(value * PEST_PRESSURE_BASIS_POINTS) / PEST_PRESSURE_BASIS_POINTS;
  return {
    weeds: round(peak.weeds),
    insects: round(peak.insects),
    disease: round(peak.disease),
  };
}

/** Converts pest pressure to a 0..1 quality factor. */
export function pestQuality(pressure: PestPressure): number {
  const maxPressure = Math.max(
    pressure.weeds,
    pressure.insects,
    pressure.disease,
  );
  return Math.max(0, 1 - maxPressure);
}

export function pestQualityFloor(
  profile?: PestProfile,
  outbreak = false,
): number {
  const maxLoss = Math.min(1, Math.max(0, profile?.maxYieldLossPct ?? 0.45));
  return 1 - Math.min(1, maxLoss + (outbreak ? 0.25 : 0));
}

export function pestTreatmentChargeCents(
  profile: PestProfile,
  acres: number,
): number {
  if (!Number.isFinite(acres) || acres < 0) {
    throw new RangeError('treatment acres must be finite and non-negative');
  }
  return Math.round(profile.treatmentCostCentsPerAcre * acres);
}

/** Kind of organism a profile describes. */
export type PestKind = 'weed' | 'insect' | 'disease';

/**
 * Published epidemiology and economics for one pest, disease or weed complex.
 * Thresholds are provisional extension-service magnitudes pending calibration.
 */
export interface PestProfile {
  readonly id: string;
  readonly name: string;
  readonly kind: PestKind;
  readonly cropIds?: readonly string[];
  /** Degree-day base and upper development thresholds, °C. */
  readonly baseTempC: number;
  readonly upperTempC: number;
  /** Degree-days needed before the population becomes damaging. */
  readonly degreeDayThreshold: number;
  /** Leaf-wetness hours per day needed for disease infection. */
  readonly leafWetnessThresholdHours?: number;
  /** Relative pressure (0..1) at which treatment pays, before economics. */
  readonly actionThreshold: number;
  /** Product + application cost per acre, cents. */
  readonly treatmentCostCentsPerAcre: number;
  /** Share of preventable loss the treatment removes, 0..1. */
  readonly treatmentEfficacy: number;
  /** Yield loss (share) at full untreated pressure. */
  readonly maxYieldLossPct: number;
  /** Crop stages where the pest is economically relevant. */
  readonly susceptibleStages?: readonly string[];
  /** True for estimate/low profiles excluded from settlement authority. */
  readonly provisional?: true;
}

/** Common Central-Iowa pest, disease and weed profiles (plan ). */
export const PEST_PROFILES: Readonly<Record<string, PestProfile>> = {
  corn_rootworm: {
    id: 'corn_rootworm',
    name: 'Corn rootworm',
    kind: 'insect',
    cropIds: ['corn', 'corn_early'],
    baseTempC: 10,
    upperTempC: 30,
    degreeDayThreshold: 550,
    actionThreshold: 0.2,
    treatmentCostCentsPerAcre: 2600,
    treatmentEfficacy: 0.75,
    maxYieldLossPct: 0.25,
    susceptibleStages: ['emergence', 'vegetative'],
  },
  soybean_aphid: {
    id: 'soybean_aphid',
    name: 'Soybean aphid',
    kind: 'insect',
    cropIds: ['soybean'],
    baseTempC: 8,
    upperTempC: 30,
    degreeDayThreshold: 420,
    actionThreshold: 0.18,
    treatmentCostCentsPerAcre: 2200,
    treatmentEfficacy: 0.8,
    maxYieldLossPct: 0.2,
    susceptibleStages: ['vegetative', 'flowering'],
  },
  two_spotted_spider_mite: {
    id: 'two_spotted_spider_mite',
    name: 'Two-spotted spider mite',
    kind: 'insect',
    cropIds: ['soybean', 'cut_flowers', 'sunflower_flowers'],
    baseTempC: 10,
    upperTempC: 35,
    degreeDayThreshold: 300,
    actionThreshold: 0.18,
    treatmentCostCentsPerAcre: 2400,
    treatmentEfficacy: 0.65,
    maxYieldLossPct: 0.3,
    susceptibleStages: ['vegetative', 'flowering', 'grain_fill'],
  },
  // Major protected-crop insect pest; the ornamental host list makes the
  // under-cover beneficial-release path reachable for cut-flower crops.
  western_flower_thrips: {
    id: 'western_flower_thrips',
    name: 'Western flower thrips',
    kind: 'insect',
    cropIds: ['cut_flowers', 'sunflower_flowers'],
    baseTempC: 10,
    upperTempC: 32,
    degreeDayThreshold: 350,
    actionThreshold: 0.16,
    treatmentCostCentsPerAcre: 2100,
    treatmentEfficacy: 0.7,
    maxYieldLossPct: 0.22,
    susceptibleStages: ['vegetative', 'flowering'],
  },
  gray_leaf_spot: {
    id: 'gray_leaf_spot',
    name: 'Gray leaf spot',
    kind: 'disease',
    cropIds: ['corn', 'corn_early'],
    baseTempC: 10,
    upperTempC: 30,
    degreeDayThreshold: 480,
    leafWetnessThresholdHours: 12,
    actionThreshold: 0.22,
    treatmentCostCentsPerAcre: 3000,
    treatmentEfficacy: 0.65,
    maxYieldLossPct: 0.18,
    susceptibleStages: ['vegetative', 'flowering', 'grain_fill'],
  },
  white_mould: {
    id: 'white_mould',
    name: 'Soybean white mould',
    kind: 'disease',
    cropIds: ['soybean'],
    baseTempC: 5,
    upperTempC: 28,
    degreeDayThreshold: 380,
    leafWetnessThresholdHours: 16,
    actionThreshold: 0.2,
    treatmentCostCentsPerAcre: 2800,
    treatmentEfficacy: 0.55,
    maxYieldLossPct: 0.22,
    susceptibleStages: ['flowering', 'grain_fill'],
  },
  fusarium_head_blight: {
    id: 'fusarium_head_blight',
    name: 'Fusarium head blight',
    kind: 'disease',
    cropIds: ['winter_wheat', 'barley', 'oats'],
    baseTempC: 5,
    upperTempC: 30,
    degreeDayThreshold: 400,
    leafWetnessThresholdHours: 15,
    actionThreshold: 0.16,
    treatmentCostCentsPerAcre: 2400,
    treatmentEfficacy: 0.6,
    maxYieldLossPct: 0.3,
    susceptibleStages: ['flowering'],
  },
  potato_late_blight: {
    id: 'potato_late_blight',
    name: 'Potato late blight',
    kind: 'disease',
    cropIds: ['potato'],
    baseTempC: 7.2,
    upperTempC: 29,
    degreeDayThreshold: 320,
    leafWetnessThresholdHours: 10,
    actionThreshold: 0.15,
    treatmentCostCentsPerAcre: 4200,
    treatmentEfficacy: 0.7,
    maxYieldLossPct: 0.5,
    susceptibleStages: ['vegetative', 'flowering', 'grain_fill'],
  },
  // Provisional (estimate/low) virus/bacterial profiles expose PVY and blackleg
  // through the advisory pressure and treatment-decision surface. Appended after
  // late blight so potato's first-match infection-pressure path keeps the blight profile; their grade effects need a dedicated persisted pressure channel and are not claimed.
  potato_pvy: {
    id: 'potato_pvy',
    name: 'Potato virus Y',
    kind: 'disease',
    cropIds: ['potato'],
    baseTempC: 10,
    upperTempC: 30,
    degreeDayThreshold: 420,
    actionThreshold: 0.12,
    treatmentCostCentsPerAcre: 3800,
    treatmentEfficacy: 0.55,
    maxYieldLossPct: 0.3,
    susceptibleStages: ['emergence', 'vegetative'],
    provisional: true,
  },
  potato_blackleg: {
    id: 'potato_blackleg',
    name: 'Potato blackleg',
    kind: 'disease',
    cropIds: ['potato'],
    baseTempC: 7.2,
    upperTempC: 27,
    degreeDayThreshold: 360,
    leafWetnessThresholdHours: 14,
    actionThreshold: 0.14,
    treatmentCostCentsPerAcre: 3200,
    treatmentEfficacy: 0.5,
    maxYieldLossPct: 0.28,
    susceptibleStages: ['emergence', 'vegetative'],
    provisional: true,
  },
  waterhemp: {
    id: 'waterhemp',
    name: 'Waterhemp',
    kind: 'weed',
    cropIds: ['corn', 'corn_early', 'soybean'],
    baseTempC: 10,
    upperTempC: 35,
    degreeDayThreshold: 250,
    actionThreshold: 0.18,
    treatmentCostCentsPerAcre: 1800,
    treatmentEfficacy: 0.85,
    maxYieldLossPct: 0.3,
    susceptibleStages: ['emergence', 'vegetative', 'flowering'],
  },
  // Shared Sclerotinia host: dry beans, sunflower and canola carry the same
  // soilborne pathogen. Provisional loss/efficacy band pending cultivar
  // calibration.
  dry_bean_sclerotinia: {
    id: 'dry_bean_sclerotinia',
    name: 'Sclerotinia (dry bean / sunflower / canola)',
    kind: 'disease',
    cropIds: ['dry_bean', 'sunflower', 'canola'],
    baseTempC: 10,
    upperTempC: 28,
    degreeDayThreshold: 380,
    leafWetnessThresholdHours: 12,
    actionThreshold: 0.2,
    treatmentCostCentsPerAcre: 3200,
    treatmentEfficacy: 0.6,
    maxYieldLossPct: 0.25,
    susceptibleStages: ['flowering', 'grain_fill'],
  },
  // Pumpkin foliar disease: a humid, leaf-wet canopy through flowering and
  // fruit fill builds powdery mildew pressure. Non-provisional so leaf-wetness
  // hours and humidity reach the pet pressure, the scout-before-spray gate and
  // the harvest loss band.
  pumpkin_powdery_mildew: {
    id: 'pumpkin_powdery_mildew',
    name: 'Pumpkin powdery mildew',
    kind: 'disease',
    cropIds: ['pumpkin'],
    baseTempC: 10,
    upperTempC: 32,
    degreeDayThreshold: 360,
    leafWetnessThresholdHours: 12,
    actionThreshold: 0.18,
    treatmentCostCentsPerAcre: 3200,
    treatmentEfficacy: 0.6,
    maxYieldLossPct: 0.25,
    susceptibleStages: ['flowering', 'grain_fill'],
  },
};

// @lat: [[tools#Agent tools#Observations]]
/** Label carried by every provisional pest profile wherever it is published. */
export const PROVISIONAL_PEST_LABEL = 'provisional-advisory' as const;

/**
 * Disclosure block for one pest profile: a provisional profile never appears
 * as calibrated truth, and `provisional` mirrors `PestProfile.provisional`.
 */
export function pestProfileDisclosure(profile: {
  readonly provisional?: true;
}): {
  readonly provisional: boolean;
  readonly label?: typeof PROVISIONAL_PEST_LABEL;
} {
  return profile.provisional === true
    ? { provisional: true, label: PROVISIONAL_PEST_LABEL }
    : { provisional: false };
}

/**
 * One authority for choosing the economically relevant pest profile of a
 * crop. Purpose: scouting, weather stress and harvest settlement must name the
 * same profile — previously scouting sorted by id while settlement used the
 * insertion-order first match. Owner: pests; Sync: provisional profiles are
 * excluded unless explicitly requested and stage gates use `susceptibleStages`.
 */
export function profileForCropState(
  cropId: string,
  components?: {
    readonly weeds: number;
    readonly insects: number;
    readonly disease: number;
  },
  options?: {
    readonly stage?: string;
    readonly persistedProfileId?: string;
    readonly includeProvisional?: boolean;
    readonly degreeDays?: number;
    readonly leafWetnessHours?: number;
    /**
     * Restrict candidates to these guilds. A `focus:'pest'` scout passes the
     * insect and disease guilds so a higher weed pressure cannot name a weed
     * profile (and fail the fungicide/insecticide gate) for a pest read.
     */
    readonly guilds?: readonly PestKind[];
  },
): PestProfile | undefined {
  const pressureFor = (kind: PestKind): number =>
    components === undefined
      ? 0
      : kind === 'disease'
        ? components.disease
        : kind === 'insect'
          ? components.insects
          : components.weeds;
  // Weather suitability ranks otherwise tied profiles (e.g. the two
  // provisional potato diseases that share one disease pressure). It combines
  // accumulated degree-days against the profile's published threshold with
  // the day's leaf wetness against the wetness threshold. Without weather the
  // ranking is neutral and insertion order deterministically breaks the tie.
  const suitability = (profile: PestProfile): number => {
    const thermalShare =
      options?.degreeDays === undefined
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              options.degreeDays / Math.max(1, profile.degreeDayThreshold),
            ),
          );
    const wetnessShare =
      profile.kind !== 'disease' || options?.leafWetnessHours === undefined
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              options.leafWetnessHours /
                Math.max(1, profile.leafWetnessThresholdHours ?? 12),
            ),
          );
    return thermalShare * wetnessShare;
  };
  let chosen: PestProfile | undefined;
  let chosenPressure = -1;
  let chosenSuitability = -1;
  for (const profile of Object.values(PEST_PROFILES)) {
    if (!(profile.cropIds?.includes(cropId) ?? false)) continue;
    // A persisted profile id is the state-derived settlement choice: it wins
    // even if the profile is provisional (the advisory path can request those)
    // and even if today's stage is past its susceptible window (the settled
    // loss was booked earlier in the season).
    if (options?.persistedProfileId === profile.id) return profile;
    if (
      options?.guilds !== undefined &&
      !options.guilds.includes(profile.kind)
    ) {
      continue;
    }
    if (profile.provisional === true && options?.includeProvisional !== true) {
      continue;
    }
    if (
      options?.stage !== undefined &&
      profile.susceptibleStages !== undefined &&
      !profile.susceptibleStages.includes(options.stage)
    ) {
      continue;
    }
    const pressure = pressureFor(profile.kind);
    const score = suitability(profile);
    if (
      chosen === undefined ||
      pressure > chosenPressure ||
      (pressure === chosenPressure && score > chosenSuitability)
    ) {
      chosen = profile;
      chosenPressure = pressure;
      chosenSuitability = score;
    }
  }
  return chosen;
}

/**
 * Guild check for a persisted settlement profile. Purpose: a `settledPestProfileId`
 * stamped for one guild (e.g. `waterhemp`) must never price a different guild's
 * disease block; only a profile of the expected guild and crop is honoured.
 * Owner: pests; Sync: `profileForCropState`'s persisted id still wins for its
 * own guild.
 */
export function persistedProfileIdForGuild(
  profileId: string | undefined,
  guild: PestKind,
  cropId?: string,
): string | undefined {
  if (profileId === undefined) return undefined;
  const profile = PEST_PROFILES[profileId];
  if (profile === undefined || profile.kind !== guild) return undefined;
  if (cropId !== undefined && !(profile.cropIds?.includes(cropId) ?? false)) {
    return undefined;
  }
  return profile.id;
}

/**
 * Guild a crop-protection product acts on. Purpose: a treatment is priced by
 * what it controls, never by whichever pest happened to settle the field.
 * Owner: pests; Sync: catalog crop-protection ids are `herbicide-*`,
 * `insecticide-*` and `fungicide-*`.
 */
export function pestGuildForProduct(productId: string): PestKind | undefined {
  const id = productId.toLowerCase();
  if (id.includes('herbicide')) return 'weed';
  if (id.includes('insecticide')) return 'insect';
  if (id.includes('fungicide')) return 'disease';
  return undefined;
}

/**
 * One resolver for treatment cost: the profile pricing a treatment of `guild`
 * on `cropId`; a settled profile wins only for the same guild, else the crop's
 * own non-provisional profile answers. Its `treatmentCostCentsPerAcre` is what
 * threshold advice published, so ledger and decision cannot disagree.
 */
export function treatmentProfileForGuild(input: {
  readonly cropId: string;
  readonly guild: PestKind;
  readonly stage?: string;
  readonly settledProfileId?: string;
}): PestProfile | undefined {
  const settled =
    input.settledProfileId === undefined
      ? undefined
      : PEST_PROFILES[input.settledProfileId];
  if (
    settled !== undefined &&
    settled.kind === input.guild &&
    (settled.cropIds?.includes(input.cropId) ?? false)
  ) {
    return settled;
  }
  const candidates = Object.values(PEST_PROFILES).filter(
    (profile) =>
      profile.kind === input.guild &&
      profile.provisional !== true &&
      (profile.cropIds?.includes(input.cropId) ?? false),
  );
  const stage = input.stage;
  if (stage === undefined) return candidates[0];
  return (
    candidates.find(
      (profile) =>
        profile.susceptibleStages === undefined ||
        profile.susceptibleStages.includes(stage),
    ) ?? candidates[0]
  );
}

/**
 * Every settled guild of a crop that carries pressure today.
 * Purpose: beneficial settlement must credit a release targeting any
 * pressured guild, not only the single profile `profileForCropState` picks.
 * Owner: pests; Sync: same crop/stage/provisional filters as the profile choice,
 * and the persisted settled profile id is always retained.
 */
export function pestProfileIdsForPressure(
  cropId: string,
  components: {
    readonly weeds: number;
    readonly insects: number;
    readonly disease: number;
  },
  options?: {
    readonly stage?: string;
    readonly settledProfileId?: string;
  },
): string[] {
  const pressureFor = (kind: PestKind): number =>
    kind === 'disease'
      ? components.disease
      : kind === 'insect'
        ? components.insects
        : components.weeds;
  const ids: string[] = [];
  for (const profile of Object.values(PEST_PROFILES)) {
    if (!(profile.cropIds?.includes(cropId) ?? false)) continue;
    if (profile.provisional === true) continue;
    if (
      options?.stage !== undefined &&
      profile.susceptibleStages !== undefined &&
      !profile.susceptibleStages.includes(options.stage)
    ) {
      continue;
    }
    if (pressureFor(profile.kind) > 0) ids.push(profile.id);
  }
  const settled = options?.settledProfileId;
  if (settled !== undefined && !ids.includes(settled)) ids.push(settled);
  return ids;
}

/**
 * Crop ids the shared Sclerotinia profile covers (dry bean, sunflower and
 * canola). Purpose: the host crops share one soilborne pathogen, so every
 * readout and settlement gate must ask this authority instead of hard-coding
 * dry bean.
 */
export function sclerotiniaHostCropIds(): readonly string[] {
  return PEST_PROFILES['dry_bean_sclerotinia']?.cropIds ?? [];
}

/** True when the shared Sclerotinia profile applies to this crop. */
export function sclerotiniaAffectsCrop(cropId: string | undefined): boolean {
  return cropId !== undefined && sclerotiniaHostCropIds().includes(cropId);
}

/**
 * Sclerotinia pressure published to both settlement and observation.
 * Purpose: one wetness-shaped value drives the dry-bean disease grade, the
 * spray advisory and the field status readout. Owner: pests; Sync: threshold
 * and loss band come from `PEST_PROFILES.dry_bean_sclerotinia`.
 */
export function sclerotiniaDiseasePressure(input: {
  readonly infectionPressure?: number | null | undefined;
  readonly leafWetnessHours?: number | null | undefined;
}): number {
  const rawPressure =
    typeof input.infectionPressure === 'number' &&
    Number.isFinite(input.infectionPressure)
      ? input.infectionPressure
      : 0;
  const pressure = Math.max(0, Math.min(1, rawPressure));
  const threshold =
    PEST_PROFILES['dry_bean_sclerotinia']?.leafWetnessThresholdHours ?? 12;
  const wetnessShare =
    typeof input.leafWetnessHours === 'number' &&
    Number.isFinite(input.leafWetnessHours)
      ? Math.max(
          0,
          Math.min(1, input.leafWetnessHours / Math.max(1, threshold)),
        )
      : 1;
  return Math.max(0, Math.min(1, pressure * wetnessShare));
}

/** Provisional crop value used to price an observation-driven pest alert. */
export const PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000;

export interface PestCropValueInput {
  readonly yield_ceiling: { readonly quantity: number } | null;
  readonly base_price: { readonly amount_cents: number } | null;
}

// @lat: [[precision-agronomy#Precision agronomy#Reachability and shared authorities]]
export function pestCropValueCentsPerAcre(
  crop: PestCropValueInput | null | undefined,
): number | undefined {
  if (crop == null || crop.yield_ceiling == null || crop.base_price == null) {
    return undefined;
  }
  const value = Math.round(
    crop.yield_ceiling.quantity * crop.base_price.amount_cents,
  );
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function pestSettledValueFactor(input: {
  readonly profile: PestProfile;
  readonly pressure: number;
  readonly consecutiveDays?: number;
}): number {
  return pestSettlementEconomics({
    profile: input.profile,
    pressure: input.pressure,
    cropValueCentsPerAcre: 1,
    ...(input.consecutiveDays === undefined
      ? {}
      : { consecutiveDays: input.consecutiveDays }),
  }).valueFactor;
}

/**
 * Agent-facing alerts from persisted scouting observations. Purpose: an
 * above-threshold field read must surface an actionable pest alert with the
 * registered enabling tool rather than sitting silently in history. Owner:
 * pests; Sync: reuses `profileForCropState` and `pestTreatmentDecision` so the
 * advisory threshold matches settlement economics exactly.
 */
export function pestObservationAlerts(
  state: FarmState,
  catalog?: {
    readonly crops: {
      readonly crops: readonly (PestCropValueInput & { readonly id: string })[];
    };
  },
): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  /** Catalog-backed crop value, or a disclosed provisional flat proxy. */
  readonly valueBasis?: 'catalog' | 'provisional_flat_proxy';
  readonly basis?: 'advisory-projection';
  readonly settlementInput?: false;
  readonly provisional?: boolean;
  readonly label?: string;
  /** State-derived thresholds and stage window the alert was priced from. */
  readonly data?: {
    readonly profileId: string;
    readonly pressure: number;
    readonly economicThreshold: number;
    readonly actionThreshold: number;
    readonly susceptibleStages: readonly string[] | null;
    readonly stage: string | null;
    readonly cropId: string;
    readonly cropValueCentsPerAcre: number;
    readonly cropValueBasis: 'catalog' | 'provisional_flat_proxy';
  };
}[] {
  const alerts: {
    readonly id: string;
    readonly kind: 'event';
    readonly message: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly enablingTool: string;
    readonly valueBasis?: 'catalog' | 'provisional_flat_proxy';
    readonly basis?: 'advisory-projection';
    readonly settlementInput?: false;
    readonly provisional?: boolean;
    readonly label?: string;
    readonly data?: {
      readonly profileId: string;
      readonly pressure: number;
      readonly economicThreshold: number;
      readonly actionThreshold: number;
      readonly susceptibleStages: readonly string[] | null;
      readonly stage: string | null;
      readonly cropId: string;
      readonly cropValueCentsPerAcre: number;
      readonly cropValueBasis: 'catalog' | 'provisional_flat_proxy';
    };
  }[] = [];
  for (const field of state.fields) {
    const history = field.scoutingHistory ?? [];
    const components = pestScoutingPressureComponents(history);
    const stands: Array<{
      readonly zoneId?: string;
      readonly cropId: string;
      readonly stage?: string;
      readonly infectionPressure?: number;
    }> = [];
    if (field.cropStand !== undefined) {
      stands.push({
        cropId: field.cropStand.cropId,
        ...(field.cropStand.stage === undefined
          ? {}
          : { stage: field.cropStand.stage }),
        ...(field.cropStand.infectionPressure === undefined
          ? {}
          : { infectionPressure: field.cropStand.infectionPressure }),
      });
    } else {
      for (const zone of field.zones ?? []) {
        if (zone.cropStand === undefined) continue;
        stands.push({
          zoneId: zone.id,
          cropId: zone.cropStand.cropId,
          ...(zone.cropStand.stage === undefined
            ? {}
            : { stage: zone.cropStand.stage }),
          ...(zone.cropStand.infectionPressure === undefined
            ? {}
            : { infectionPressure: zone.cropStand.infectionPressure }),
        });
      }
    }
    for (const stand of stands) {
      // Per-guild pressure: the live leaf-wetness reading is the disease
      // authority, while scouting supplies the insect and weed reads. A single
      // scalar would let an insect tie shadow the disease;
      // `corn_rootworm` is inserted before `gray_leaf_spot`.
      const guildPressure = {
        weeds: components.weeds,
        insects: components.insects,
        disease: Math.max(components.disease, stand.infectionPressure ?? 0),
      };
      if (
        !(
          guildPressure.weeds > 0 ||
          guildPressure.insects > 0 ||
          guildPressure.disease > 0
        )
      ) {
        continue;
      }
      for (const profile of Object.values(PEST_PROFILES)) {
        if (!(profile.cropIds ?? []).includes(stand.cropId)) continue;
        if (
          stand.stage !== undefined &&
          profile.susceptibleStages !== undefined &&
          !profile.susceptibleStages.includes(stand.stage as never)
        ) {
          continue;
        }
        // A provisional profile only alerts when a scouting record actually
        // named it: it is an estimate, not a weather-only claim, and must not
        // be fabricated from an unrelated late-blight pressure reading.
        const scoutedProvisionalPressure =
          profile.provisional === true
            ? pestScoutingPressureComponents(
                history.filter(
                  (entry) => entry.treatment?.profileId === profile.id,
                ),
              ).disease
            : undefined;
        if (
          profile.provisional === true &&
          !((scoutedProvisionalPressure ?? 0) > 0)
        ) {
          continue;
        }
        const pressure =
          profile.kind === 'weed'
            ? guildPressure.weeds
            : profile.kind === 'insect'
              ? guildPressure.insects
              : (scoutedProvisionalPressure ?? guildPressure.disease);
        if (!(pressure > 0)) continue;
        const stageSusceptible =
          profile.susceptibleStages === undefined ||
          stand.stage === undefined ||
          profile.susceptibleStages.includes(stand.stage as never);
        const crop = catalog?.crops.crops.find(
          (candidate) => candidate.id === stand.cropId,
        );
        const catalogValue = pestCropValueCentsPerAcre(crop);
        const usingFlatProxy = catalogValue === undefined;
        const cropValueCentsPerAcre =
          catalogValue ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE;
        const decision = pestTreatmentDecision({
          profile,
          pressure,
          cropValueCentsPerAcre,
          stageSusceptible,
          cropId: stand.cropId,
        });
        if (!decision.treat) continue;
        const susceptibleStages =
          profile.susceptibleStages === undefined
            ? null
            : [...profile.susceptibleStages];
        const stageWindowText =
          susceptibleStages === null
            ? ''
            : ` (stages: ${susceptibleStages.join('/')}; action threshold ${Math.round(profile.actionThreshold * 100)}%)`;
        alerts.push({
          id:
            stand.zoneId === undefined
              ? `pest:threshold:${field.id}:${profile.id}`
              : `pest:threshold:${field.id}:${stand.zoneId}:${profile.id}`,
          kind: 'event',
          message: `${profile.name} on ${field.id}${stand.zoneId === undefined ? '' : ` zone ${stand.zoneId}`} at ${Math.round(pressure * 100)}% exceeds the economic threshold (${Math.round(decision.economicThreshold * 100)}%)${stageWindowText}; scout to confirm, then treat`,
          severity: pressure >= 0.55 ? 'high' : 'medium',
          enablingTool: 'spray_field',
          data: {
            profileId: profile.id,
            pressure,
            economicThreshold: decision.economicThreshold,
            actionThreshold: profile.actionThreshold,
            susceptibleStages,
            stage: stand.stage ?? null,
            cropId: stand.cropId,
            cropValueCentsPerAcre,
            cropValueBasis: usingFlatProxy
              ? ('provisional_flat_proxy' as const)
              : ('catalog' as const),
          },
          ...(profile.provisional === true
            ? pestProfileDisclosure(profile)
            : {}),
          // IPM-06: a flat per-acre proxy is advisory only and never a settlement
          // input; disclose it whenever the crop has no catalog price/yield row.
          ...(usingFlatProxy
            ? {
                valueBasis: 'provisional_flat_proxy' as const,
                basis: 'advisory-projection' as const,
                settlementInput: false as const,
              }
            : {}),
        });
        const compatibleBeneficials = Object.values(BENEFICIAL_PROFILES)
          .filter((beneficial) =>
            (beneficial.targetPestIds as readonly string[]).includes(
              profile.id,
            ),
          )
          .map((beneficial) => beneficial.id);
        const alreadyReleased = (field.beneficials ?? []).some((release) => {
          if (!isActiveBeneficialRelease(release, state.clock)) return false;
          const beneficial = Object.values(BENEFICIAL_PROFILES).find(
            (candidate) => candidate.id === release.beneficialId,
          );
          return (
            beneficial?.targetPestIds.includes(
              profile.id as (typeof beneficial.targetPestIds)[number],
            ) ?? false
          );
        });
        if (compatibleBeneficials.length > 0 && !alreadyReleased) {
          alerts.push({
            id:
              stand.zoneId === undefined
                ? `pest:threshold:${field.id}:${profile.id}:beneficial`
                : `pest:threshold:${field.id}:${stand.zoneId}:${profile.id}:beneficial`,
            kind: 'event',
            message: `${profile.name} on ${field.id}${stand.zoneId === undefined ? '' : ` zone ${stand.zoneId}`} can be suppressed biologically with ${compatibleBeneficials.join(', ')}; release_beneficials is an alternative to spraying`,
            severity: pressure >= 0.55 ? 'high' : 'medium',
            enablingTool: 'release_beneficials',
            data: {
              profileId: profile.id,
              pressure,
              economicThreshold: decision.economicThreshold,
              actionThreshold: profile.actionThreshold,
              susceptibleStages,
              stage: stand.stage ?? null,
              cropId: stand.cropId,
              cropValueCentsPerAcre,
              cropValueBasis: usingFlatProxy
                ? ('provisional_flat_proxy' as const)
                : ('catalog' as const),
            },
            ...(profile.provisional === true
              ? pestProfileDisclosure(profile)
              : {}),
            ...(usingFlatProxy
              ? {
                  valueBasis: 'provisional_flat_proxy' as const,
                  basis: 'advisory-projection' as const,
                  settlementInput: false as const,
                }
              : {}),
          });
        }
      }
    }
  }
  return alerts;
}

/** Booked economics from the profile that actually settled one harvest. */
export interface PestSettlementEconomics {
  readonly profileId: string;
  readonly pressure: number;
  readonly treatmentCostCentsPerAcre: number;
  readonly treatmentEfficacy: number;
  readonly maxYieldLossPct: number;
  readonly preventableLossCentsPerAcre: number;
  readonly netBenefitCentsPerAcre: number;
  readonly valueFactor: number;
}

/**
 * Books the published cost and efficacy of the selected profile. Purpose:
 * settlement must price the same profile scouting named, with the id derived
 * from state rather than re-selected by insertion order. Owner: pests; Sync:
 * the loss band and treatment decision are the single economics authority.
 */
export function pestSettlementEconomics(input: {
  readonly profile: PestProfile;
  readonly pressure: number;
  readonly cropValueCentsPerAcre: number;
  readonly consecutiveDays?: number;
}): PestSettlementEconomics {
  const share =
    input.consecutiveDays === undefined
      ? 1
      : pestGraduatedLossShare(input.consecutiveDays);
  const pressure = Math.max(0, Math.min(1, input.pressure * share));
  const band = pestLossBand({
    profile: input.profile,
    cropValueCentsPerAcre: input.cropValueCentsPerAcre,
    pressure,
  });
  return {
    profileId: input.profile.id,
    pressure: band.pressure,
    treatmentCostCentsPerAcre: band.treatmentCostCentsPerAcre,
    treatmentEfficacy: input.profile.treatmentEfficacy,
    maxYieldLossPct: input.profile.maxYieldLossPct,
    preventableLossCentsPerAcre: band.preventableLossCentsPerAcre,
    netBenefitCentsPerAcre: band.netBenefitCentsPerAcre,
    valueFactor:
      Math.round(Math.max(0, 1 - band.untreatedLossPct) * 10_000) / 10_000,
  };
}

/** Degree-days accumulated on one day using the daily mean, capped at upper. */
export function pestDegreeDaysForDay(
  baseTempC: number,
  upperTempC: number,
  tMinC: number,
  tMaxC: number,
): number {
  for (const [label, value] of [
    ['base temperature', baseTempC],
    ['upper temperature', upperTempC],
    ['minimum temperature', tMinC],
    ['maximum temperature', tMaxC],
  ] as const) {
    if (!Number.isFinite(value)) {
      throw new RangeError(`${label} must be finite`);
    }
  }
  if (upperTempC <= baseTempC) {
    throw new RangeError('upper temperature must exceed base temperature');
  }
  const low = Math.max(baseTempC, Math.min(upperTempC, tMinC));
  const high = Math.max(baseTempC, Math.min(upperTempC, tMaxC));
  return Math.max(0, (low + high) / 2 - baseTempC);
}

/**
 * Leaf-wetness hours per day from rain, overnight dew and optional humidity.
 * Rain wets the canopy for most of the day; clear humid nights add dew.
 */
export function leafWetnessHours(input: {
  readonly precipMm: number;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly humidityPct?: number;
}): number {
  if (!Number.isFinite(input.precipMm) || input.precipMm < 0) {
    throw new RangeError('precipitation must be finite and non-negative');
  }
  if (!Number.isFinite(input.tMinC) || !Number.isFinite(input.tMaxC)) {
    throw new RangeError('temperatures must be finite');
  }
  if (
    input.humidityPct !== undefined &&
    (!Number.isFinite(input.humidityPct) ||
      input.humidityPct < 0 ||
      input.humidityPct > 100)
  ) {
    throw new RangeError('humidity must be between 0 and 100');
  }
  const rainHours = Math.min(24, input.precipMm * 2.5);
  const humidity = (input.humidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT) / 100;
  const dewGap = Math.max(0, 12 - input.tMinC);
  const dewHours = Math.min(10, dewGap * humidity * 1.5);
  return Math.max(0, Math.min(24, Math.max(rainHours, dewHours)));
}

/** Share of a profile's published degree-day requirement already accumulated. */
export function pestDegreeDayShare(
  profile: PestProfile,
  degreeDays: number,
): number {
  if (!Number.isFinite(degreeDays) || degreeDays < 0) {
    throw new RangeError('degree-days must be finite and non-negative');
  }
  return Math.max(
    0,
    Math.min(1, degreeDays / Math.max(1, profile.degreeDayThreshold)),
  );
}

const PEST_DAILY_GDD_REFERENCE = 10;

/** Weather inputs used to scale daily pest growth from leaf wetness and GDD. */
export interface PestWeatherGrowthInput {
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly leafWetnessHours?: number;
  readonly humidityPct?: number;
  readonly relativeHumidityPct?: number;
  readonly degreeDays?: number;
}

/** Bounded growth multiplier derived from the published wetness and GDD terms. */
export function pestWeatherGrowthFactor(
  profile: PestProfile | undefined,
  kind: PestKind,
  weather: PestWeatherGrowthInput,
): number {
  const degreeDays =
    weather.degreeDays ??
    pestDegreeDaysForDay(
      profile?.baseTempC ?? 10,
      profile?.upperTempC ?? 30,
      weather.tMinC,
      weather.tMaxC,
    );
  const thermal = Math.max(
    0,
    Math.min(1, degreeDays / PEST_DAILY_GDD_REFERENCE),
  );
  const thermalFactor = 0.75 + 0.5 * thermal;
  if (kind !== 'disease') return thermalFactor;
  const humidityPct = weather.humidityPct ?? weather.relativeHumidityPct;
  const wetHours =
    weather.leafWetnessHours ??
    leafWetnessHours({
      precipMm: weather.precipMm,
      tMinC: weather.tMinC,
      tMaxC: weather.tMaxC,
      ...(humidityPct === undefined ? {} : { humidityPct }),
    });
  const threshold = Math.max(1, profile?.leafWetnessThresholdHours ?? 12);
  const wetness = Math.max(0, Math.min(1, wetHours / threshold));
  return Math.min(2, thermalFactor * (0.75 + 0.5 * wetness));
}

/**
 * Disease infection pressure from accumulated degree-days, canopy wetness and
 * prior inoculum. A wet day below the wetness threshold contributes little.
 */
export function diseaseInfectionPressure(input: {
  readonly profile: PestProfile;
  readonly degreeDays: number;
  readonly leafWetnessHours: number;
  readonly canopySusceptibility?: number;
  readonly inoculum?: number;
}): number {
  const profile = input.profile;
  if (profile.kind !== 'disease') {
    throw new TypeError(`pest ${profile.id} is not a disease profile`);
  }
  if (!Number.isFinite(input.degreeDays) || input.degreeDays < 0) {
    throw new RangeError('degree-days must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.leafWetnessHours) ||
    input.leafWetnessHours < 0 ||
    input.leafWetnessHours > 24
  ) {
    throw new RangeError('leaf wetness hours must be between 0 and 24');
  }
  const thermal = pestDegreeDayShare(profile, input.degreeDays);
  const wetThreshold = profile.leafWetnessThresholdHours ?? 12;
  const wetness = Math.max(
    0,
    Math.min(1, (input.leafWetnessHours - wetThreshold * 0.5) / wetThreshold),
  );
  const canopy = Math.max(0, Math.min(1, input.canopySusceptibility ?? 1));
  const inoculum = Math.max(0, Math.min(1, input.inoculum ?? 0));
  return Math.max(
    0,
    Math.min(1, thermal * wetness * canopy * (0.6 + 0.4 * inoculum)),
  );
}

// @lat: [[crops#Crops and soil#Yield and harvest#Yield formation and stress]]
/** Un-treated pest pressure from degree-days, rotation and canopy stage. */
export function pestDegreeDayPressure(input: {
  readonly profile: PestProfile;
  readonly degreeDays: number;
  readonly rotationPressure?: number;
  readonly leafWetnessHours?: number;
}): number {
  const profile = input.profile;
  const thermal = pestDegreeDayShare(profile, input.degreeDays);
  const rotation = Math.max(0, Math.min(1, input.rotationPressure ?? 0));
  if (profile.kind === 'disease') {
    return diseaseInfectionPressure({
      profile,
      degreeDays: input.degreeDays,
      leafWetnessHours: input.leafWetnessHours ?? 0,
      inoculum: rotation,
    });
  }
  return Math.max(0, Math.min(1, thermal * (0.85 + 0.15 * rotation)));
}

export function pestAdvisoryPressure(input: {
  readonly profile: PestProfile;
  readonly degreeDays: number;
  readonly observedPressure?: number;
  readonly leafWetnessHours?: number;
}): number {
  const observed =
    typeof input.observedPressure === 'number' &&
    Number.isFinite(input.observedPressure)
      ? Math.max(0, Math.min(1, input.observedPressure))
      : 0;
  return pestDegreeDayPressure({
    profile: input.profile,
    degreeDays: input.degreeDays,
    rotationPressure: observed,
    ...(input.leafWetnessHours === undefined
      ? {}
      : { leafWetnessHours: input.leafWetnessHours }),
  });
}

/** Economic threshold and payback for one treatment decision. */
export interface PestTreatmentDecision {
  /** Pressure 0..1 at which the preventable loss equals treatment cost. */
  readonly economicThreshold: number;
  readonly currentPressure: number;
  readonly preventableLossPct: number;
  readonly preventableLossCentsPerAcre: number;
  readonly treatmentCostCentsPerAcre: number;
  readonly netBenefitCentsPerAcre: number;
  readonly treat: boolean;
}

/** Neutral crop pest-stress weight when a caller cannot name the crop. */
const DEFAULT_PEST_SENSITIVITY = 1 / 6;

function clampPressure(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * Pest-stress weight a crop applies to `pestQuality` in the daily quality
 * product. Purpose: the treatment threshold starts from the same exponent the
 * live yield channel uses. Owner: pests; Sync: `CROP_STRESS_WEIGHTS` weight 3
 * (pest) through `sensitivitiesForCrop`.
 */
export function pestStressSensitivity(cropId: string | undefined): number {
  if (cropId === undefined || cropId.length === 0) {
    return DEFAULT_PEST_SENSITIVITY;
  }
  return sensitivitiesForCrop(cropId)[3];
}

/**
 * Untreated daily pest quality: `max(1 - maxYieldLossPct, 1 - pressure)`,
 * exactly what `fieldPestQuality` returns before the crop-stress exponent.
 */
export function pestUntreatedQuality(
  profile: PestProfile,
  pressure: number,
): number {
  const maxLoss = clampPressure(profile.maxYieldLossPct);
  return Math.max(1 - maxLoss, 1 - clampPressure(pressure));
}

/**
 * Treated daily pest quality after a pass at `efficacy`: the untreated floor
 * plus the share of headroom the treatment recovers. Sync: `fieldPestQuality`
 * resets a sprayed stand with the same floor/efficacy arithmetic.
 */
export function pestTreatedQuality(
  profile: PestProfile,
  efficacy: number = profile.treatmentEfficacy,
): number {
  const floor = 1 - clampPressure(profile.maxYieldLossPct);
  return floor + (1 - floor) * clampPressure(efficacy);
}

/**
 * Share of crop value a treatment recovers through the live quality channel:
 * `q_treated^w - q_untreated^w`. Owner: pests; Sync: same exponent the daily
 * quality product applies to `pestQuality` with the crop's pest weight.
 */
export function pestProtectedYieldShare(input: {
  readonly profile: PestProfile;
  readonly pressure: number;
  readonly pestSensitivity: number;
  readonly treatmentEfficacy?: number;
}): number {
  const weight = input.pestSensitivity;
  if (!(weight > 0)) return 0;
  const untreated =
    pestUntreatedQuality(input.profile, input.pressure) ** weight;
  const treated =
    pestTreatedQuality(input.profile, input.treatmentEfficacy) ** weight;
  return Math.max(0, treated - untreated);
}

/**
 * Break-even pressure where the live quality channel's protected share
 * exactly covers treatment cost. Returns 1 when the profile can never repay
 * the cost (including when the treated remainder leaves too little headroom).
 */
export function pestEconomicThresholdPressure(input: {
  readonly profile: PestProfile;
  readonly cropValueCentsPerAcre: number;
  readonly pestSensitivity: number;
}): number {
  if (
    !Number.isFinite(input.cropValueCentsPerAcre) ||
    input.cropValueCentsPerAcre < 0
  ) {
    throw new RangeError('crop value must be finite and non-negative');
  }
  const cost = Math.max(0, input.profile.treatmentCostCentsPerAcre);
  if (cost <= 0) return 0;
  const weight = input.pestSensitivity;
  if (!(weight > 0) || !(input.cropValueCentsPerAcre > 0)) return 1;
  const costShare = cost / input.cropValueCentsPerAcre;
  const treatedFactor = pestTreatedQuality(input.profile) ** weight;
  const floorFactor = pestUntreatedQuality(input.profile, 1) ** weight;
  if (treatedFactor - floorFactor <= costShare) return 1;
  const required = treatedFactor - costShare;
  if (!(required > 0)) return 1;
  const untreatedQuality = required ** (1 / weight);
  return clampPressure(1 - untreatedQuality);
}

/**
 * Compares the expected preventable loss against treatment cost. The economic
 * threshold is where the live quality channel's yield gain exactly covers
 * product, application and resistance costs, so threshold scouting is always
 * better than blanket spray.
 */
export function pestTreatmentDecision(input: {
  readonly profile: PestProfile;
  readonly pressure: number;
  readonly cropValueCentsPerAcre: number;
  readonly stageSusceptible?: boolean;
  readonly recentControlActive?: boolean;
  readonly cropId?: string;
}): PestTreatmentDecision {
  if (
    !Number.isFinite(input.cropValueCentsPerAcre) ||
    input.cropValueCentsPerAcre < 0
  ) {
    throw new RangeError('crop value must be finite and non-negative');
  }
  if (!Number.isFinite(input.pressure) || input.pressure < 0) {
    throw new RangeError('pest pressure must be finite and non-negative');
  }
  const profile = input.profile;
  const cost = Math.max(0, profile.treatmentCostCentsPerAcre);
  const pressure = clampPressure(input.pressure);
  const stageSusceptible = input.stageSusceptible !== false;
  const sensitivity = pestStressSensitivity(input.cropId);
  // Disease settlement prices a linear harvest loss band
  // (`diseaseSeverityYieldFactor`: pressure x maxYieldLossPct) recovered at the
  // profile's published efficacy, so the disease threshold uses that same
  // settlement authority. Insect and weed guilds settle through the live
  // quality exponent (`fieldPestQuality`), so they use the protected-share
  // model instead. One authority per guild keeps advice and settlement aligned.
  const diseaseGuild = profile.kind === 'disease';
  const economicThreshold = stageSusceptible
    ? diseaseGuild
      ? economicThresholdPressure({
          cropValueCentsPerAcre: input.cropValueCentsPerAcre,
          maxYieldLossPct: profile.maxYieldLossPct,
          treatmentCostCentsPerAcre: cost,
          treatmentEfficacy: profile.treatmentEfficacy,
        })
      : pestEconomicThresholdPressure({
          profile,
          cropValueCentsPerAcre: input.cropValueCentsPerAcre,
          pestSensitivity: sensitivity,
        })
    : 1;
  const protectedShare = stageSusceptible
    ? diseaseGuild
      ? clampPressure(pressure) *
        clampPressure(profile.maxYieldLossPct) *
        clampPressure(profile.treatmentEfficacy)
      : pestProtectedYieldShare({
          profile,
          pressure,
          pestSensitivity: sensitivity,
        })
    : 0;
  const preventableLossCentsPerAcre =
    input.cropValueCentsPerAcre * protectedShare;
  return {
    economicThreshold: Math.round(economicThreshold * 1000) / 1000,
    currentPressure: pressure,
    preventableLossPct: Math.round(protectedShare * 10_000) / 10_000,
    preventableLossCentsPerAcre: Math.round(preventableLossCentsPerAcre),
    treatmentCostCentsPerAcre: cost,
    netBenefitCentsPerAcre: Math.round(preventableLossCentsPerAcre - cost),
    treat:
      input.recentControlActive === true
        ? false
        : pressure >= economicThreshold && preventableLossCentsPerAcre > cost,
  };
}

/** Economic threshold for a simple crop-value/loss/treatment triple. */
export function economicThresholdPressure(input: {
  readonly cropValueCentsPerAcre: number;
  readonly maxYieldLossPct: number;
  readonly treatmentCostCentsPerAcre: number;
  readonly treatmentEfficacy: number;
}): number {
  if (
    !Number.isFinite(input.cropValueCentsPerAcre) ||
    input.cropValueCentsPerAcre < 0
  ) {
    throw new RangeError('crop value must be finite and non-negative');
  }
  if (!Number.isFinite(input.maxYieldLossPct) || input.maxYieldLossPct < 0) {
    throw new RangeError('maximum yield loss must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.treatmentCostCentsPerAcre) ||
    input.treatmentCostCentsPerAcre < 0
  ) {
    throw new RangeError('treatment cost must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.treatmentEfficacy) ||
    input.treatmentEfficacy < 0 ||
    input.treatmentEfficacy > 1
  ) {
    throw new RangeError('treatment efficacy must be between 0 and 1');
  }
  const preventable =
    input.cropValueCentsPerAcre *
    input.maxYieldLossPct *
    input.treatmentEfficacy;
  if (preventable <= 0) return 1;
  return Math.max(
    0,
    Math.min(1, input.treatmentCostCentsPerAcre / preventable),
  );
}

/** Builds the daily growth terms for a pest profile from weather and rotation. */
export function pestDailyGrowth(input: {
  readonly profile: PestProfile;
  readonly tMinC: number;
  readonly tMaxC: number;
  readonly precipMm: number;
  readonly susceptibleStage: boolean;
  readonly humidityPct?: number | undefined;
  readonly rotationPressure?: number;
  readonly daysPlanted?: number;
}): number {
  if (!input.susceptibleStage) return 0;
  const degreeDays = pestDegreeDaysForDay(
    input.profile.baseTempC,
    input.profile.upperTempC,
    input.tMinC,
    input.tMaxC,
  );
  const thermal = pestDegreeDayShare(input.profile, degreeDays);
  const stageRamp = Math.min(1, Math.max(0, input.daysPlanted ?? 0) / 30);
  const wetness =
    input.profile.kind === 'disease'
      ? Math.max(
          0,
          Math.min(
            1,
            (leafWetnessHours({
              precipMm: input.precipMm,
              tMinC: input.tMinC,
              tMaxC: input.tMaxC,
              ...(input.humidityPct === undefined
                ? {}
                : { humidityPct: input.humidityPct }),
            }) -
              (input.profile.leafWetnessThresholdHours ?? 12) * 0.5) /
              Math.max(1, input.profile.leafWetnessThresholdHours ?? 12),
          ),
        )
      : 1;
  const rotation = Math.max(0, Math.min(1, input.rotationPressure ?? 0));
  return Math.max(
    0,
    Math.min(
      0.4,
      0.03 * thermal * wetness * (0.5 + stageRamp) * (1 + rotation),
    ),
  );
}

/** Untreated-vs-treated loss band for one pest profile at a crop value (M5-08). */
export interface PestLossBand {
  readonly profileId: string;
  readonly pressure: number;
  readonly cropValueCentsPerAcre: number;
  readonly untreatedLossPct: number;
  readonly treatedLossPct: number;
  readonly preventableLossPct: number;
  readonly untreatedLossCentsPerAcre: number;
  readonly treatedLossCentsPerAcre: number;
  /** Untreated minus treated loss in cents; the band a treatment can save. */
  readonly preventableLossCentsPerAcre: number;
  readonly treatmentCostCentsPerAcre: number;
  readonly netBenefitCentsPerAcre: number;
}

/**
 * Loss-band scenario: full-season untreated loss vs the treated remainder at
 * the profile's published efficacy. The band (untreated minus treated) is
 * what scouting + timely treatment can still save; the treated remainder is
 * the floor even perfect timing cannot remove.
 */
export function pestLossBand(input: {
  readonly profile: PestProfile;
  readonly cropValueCentsPerAcre: number;
  readonly pressure?: number;
}): PestLossBand {
  if (
    !Number.isFinite(input.cropValueCentsPerAcre) ||
    input.cropValueCentsPerAcre < 0
  ) {
    throw new RangeError('crop value must be finite and non-negative');
  }
  const pressure = Math.max(0, Math.min(1, input.pressure ?? 1));
  if (!Number.isFinite(input.pressure ?? 1)) {
    throw new RangeError('pest pressure must be finite');
  }
  const efficacy = Math.max(0, Math.min(1, input.profile.treatmentEfficacy));
  const cost = Math.max(0, input.profile.treatmentCostCentsPerAcre);
  const maxLoss = Math.max(0, Math.min(1, input.profile.maxYieldLossPct));
  const untreatedLossPct = Math.round(pressure * maxLoss * 10_000) / 10_000;
  const treatedLossPct =
    Math.round(pressure * maxLoss * (1 - efficacy) * 10_000) / 10_000;
  const preventableLossPct =
    Math.round((untreatedLossPct - treatedLossPct) * 10_000) / 10_000;
  const untreatedLossCentsPerAcre = Math.round(
    input.cropValueCentsPerAcre * untreatedLossPct,
  );
  const treatedLossCentsPerAcre = Math.round(
    input.cropValueCentsPerAcre * treatedLossPct,
  );
  return {
    profileId: input.profile.id,
    pressure,
    cropValueCentsPerAcre: input.cropValueCentsPerAcre,
    untreatedLossPct,
    treatedLossPct,
    preventableLossPct,
    untreatedLossCentsPerAcre,
    treatedLossCentsPerAcre,
    preventableLossCentsPerAcre:
      untreatedLossCentsPerAcre - treatedLossCentsPerAcre,
    treatmentCostCentsPerAcre: cost,
    netBenefitCentsPerAcre:
      untreatedLossCentsPerAcre - treatedLossCentsPerAcre - cost,
  };
}

/**
 * Multi-season per-field/per-chemistry resistance projection (M5-08):
 * repeats the spray-time resistance update each season so same-mode streaks,
 * chronic under-dosing and antagonistic mixes compound across years.
 * Returns the resistance factor after each season.
 */
export function projectResistanceTrajectory(input: {
  readonly initial?: number;
  readonly seasons: number;
  readonly sameModeUsesPerSeason?: number;
  readonly underDosed?: boolean;
  readonly tankMixConflict?: boolean;
}): readonly number[] {
  if (!Number.isSafeInteger(input.seasons) || input.seasons < 0) {
    throw new RangeError('seasons must be a non-negative safe integer');
  }
  if (
    input.initial !== undefined &&
    (!Number.isFinite(input.initial) || input.initial < 0 || input.initial > 1)
  ) {
    throw new RangeError('initial resistance must be between 0 and 1');
  }
  const uses = input.sameModeUsesPerSeason ?? 1;
  if (!Number.isSafeInteger(uses) || uses < 0) {
    throw new RangeError('uses per season must be a non-negative safe integer');
  }
  let current = input.initial ?? 0;
  const trajectory: number[] = [];
  for (let season = 0; season < input.seasons; season += 1) {
    // Same-mode streak resets at each season boundary, matching the live
    // `fieldMoaResistanceDetail` prior-year reset so the projection cannot
    // outrun a real multi-season run.
    let streak = 0;
    for (let use = 0; use < uses; use += 1) {
      streak += 1;
      current = resistanceFactorAfterSpray(current, {
        underDosed: input.underDosed ?? false,
        sameModeStreak: streak,
        tankMixConflict: input.tankMixConflict ?? false,
      });
    }
    trajectory.push(current);
  }
  return trajectory;
}

/**
 * Published crop-bound fungicide windows: one rule per crop names the profile
 * pricing the risk and the deadline relative to the stand's own projected
 * flowering day, so an alert can name a field, a deadline and the spray tool
 * without inventing a hidden calendar. Observation only.
 */
export interface CropSprayWindowRule {
  readonly cropId:
    | 'dry_bean'
    | 'sunflower'
    | 'canola'
    | 'barley'
    | 'potato'
    | 'corn'
    | 'corn_early'
    | 'soybean'
    | 'winter_wheat'
    | 'oats';
  readonly profileId:
    | 'dry_bean_sclerotinia'
    | 'fusarium_head_blight'
    | 'potato_late_blight'
    | 'gray_leaf_spot'
    | 'white_mould';
  readonly enablingTool: 'spray_field';
  readonly startsBeforeFloweringDays: number;
  readonly endsAfterFloweringDays: number;
  /** Pressure at which a missed window changes the realised grade. */
  readonly actionPressure: number;
}

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
export const CROP_SPRAY_WINDOWS: Readonly<
  Record<CropSprayWindowRule['cropId'], CropSprayWindowRule>
> = Object.freeze({
  dry_bean: {
    cropId: 'dry_bean',
    profileId: 'dry_bean_sclerotinia',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 10,
    actionPressure:
      PEST_PROFILES['dry_bean_sclerotinia']?.actionThreshold ?? 0.2,
  },
  // Sunflower and canola settle through the same Sclerotinia harvest branch
  // (`sclerotiniaHarvestSettlement`), so their protectant windows use the same
  // dry_bean_sclerotinia band and timing offsets.
  sunflower: {
    cropId: 'sunflower',
    profileId: 'dry_bean_sclerotinia',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 10,
    actionPressure:
      PEST_PROFILES['dry_bean_sclerotinia']?.actionThreshold ?? 0.2,
  },
  canola: {
    cropId: 'canola',
    profileId: 'dry_bean_sclerotinia',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 10,
    actionPressure:
      PEST_PROFILES['dry_bean_sclerotinia']?.actionThreshold ?? 0.2,
  },
  barley: {
    cropId: 'barley',
    profileId: 'fusarium_head_blight',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 7,
    actionPressure:
      PEST_PROFILES['fusarium_head_blight']?.actionThreshold ?? 0.16,
  },
  // The protectant window in `potatoBlightProtectantWindow` opens 10 days
  // before and closes 14 days after projected flowering; 0.3 is the same
  // pressure floor that helper uses before it records a window at all. This is
  // the spray-window action pressure (when a missed window starts costing
  // grade), distinct from the economic treatment threshold
  // (`pestTreatmentDecision`), which is ~0.018 for a 660,000¢/acre potato crop.
  potato: {
    cropId: 'potato',
    profileId: 'potato_late_blight',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 10,
    endsAfterFloweringDays: 14,
    actionPressure: 0.3,
  },
  // Corn gray leaf spot is the persona's headline disease: the protectant
  // window opens ahead of flowering and stays open through early grain fill.
  corn: {
    cropId: 'corn',
    profileId: 'gray_leaf_spot',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 10,
    actionPressure: PEST_PROFILES['gray_leaf_spot']?.actionThreshold ?? 0.22,
  },
  // `corn_early` shares the gray leaf spot profile and timing.
  corn_early: {
    cropId: 'corn_early',
    profileId: 'gray_leaf_spot',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 10,
    actionPressure: PEST_PROFILES['gray_leaf_spot']?.actionThreshold ?? 0.22,
  },
  soybean: {
    cropId: 'soybean',
    profileId: 'white_mould',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 12,
    actionPressure: PEST_PROFILES['white_mould']?.actionThreshold ?? 0.2,
  },
  winter_wheat: {
    cropId: 'winter_wheat',
    profileId: 'fusarium_head_blight',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 7,
    actionPressure:
      PEST_PROFILES['fusarium_head_blight']?.actionThreshold ?? 0.16,
  },
  // Oats is a small grain sharing the fusarium head-blight profile and window
  // with wheat and barley, so flower-time protection is observable for it too.
  oats: {
    cropId: 'oats',
    profileId: 'fusarium_head_blight',
    enablingTool: 'spray_field',
    startsBeforeFloweringDays: 7,
    endsAfterFloweringDays: 7,
    actionPressure:
      PEST_PROFILES['fusarium_head_blight']?.actionThreshold ?? 0.16,
  },
});

/** Crop-bound spray window rule, or undefined for every other crop. */
export function cropSprayWindowFor(
  cropId: string,
): CropSprayWindowRule | undefined {
  return (CROP_SPRAY_WINDOWS as Readonly<Record<string, CropSprayWindowRule>>)[
    cropId
  ];
}

/** Structured, crop-bound fungicide-window observation. */
export function cropSprayWindowAlert(input: {
  readonly cropId: string;
  readonly fieldId: string;
  readonly floweringDay: number | undefined;
  readonly currentDay: number;
  readonly pressure: number;
}): {
  readonly id: string;
  readonly kind: 'event';
  readonly severity: 'medium' | 'high';
  readonly message: string;
  readonly deadlineDay: number;
  readonly enablingTool: 'spray_field';
  readonly data: Record<string, unknown>;
} | null {
  const rule = cropSprayWindowFor(input.cropId);
  if (rule === undefined || input.floweringDay === undefined) return null;
  if (
    !Number.isSafeInteger(input.floweringDay) ||
    !Number.isSafeInteger(input.currentDay) ||
    !Number.isFinite(input.pressure)
  ) {
    throw new RangeError('spray window inputs must be finite integers');
  }
  const pressure = Math.max(0, Math.min(1, input.pressure));
  const startDay = Math.max(
    1,
    Math.min(365, input.floweringDay - rule.startsBeforeFloweringDays),
  );
  const deadlineDay = Math.max(
    1,
    Math.min(365, input.floweringDay + rule.endsAfterFloweringDays),
  );
  if (
    input.currentDay < startDay ||
    input.currentDay > deadlineDay ||
    pressure < rule.actionPressure
  ) {
    return null;
  }
  const profile = PEST_PROFILES[rule.profileId];
  if (profile === undefined) return null;
  const cropName = profile.name;
  return {
    id: `crop:spray_window:${input.cropId}:${input.fieldId}`,
    kind: 'event',
    severity: pressure >= 0.5 ? 'high' : 'medium',
    message: `${input.fieldId} ${input.cropId} ${cropName} fungicide window closes day ${deadlineDay}: pressure ${Math.round(pressure * 100)}% (spray-window action pressure ${Math.round(rule.actionPressure * 100)}%); treat before the window closes`,
    deadlineDay,
    enablingTool: rule.enablingTool,
    data: {
      fieldId: input.fieldId,
      cropId: input.cropId,
      profileId: rule.profileId,
      pressure,
      actionPressure: rule.actionPressure,
      windowStartDay: startDay,
      deadlineDay,
      treatmentCostCentsPerAcre: profile.treatmentCostCentsPerAcre,
      advisory: false,
    },
  };
}
