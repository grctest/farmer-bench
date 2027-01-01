/**
 * Plan 29 Batch 4 calibrated weather anchor, stochastic structure, extreme
 * bands and moisture/drydown behavior. Every table names its source basis,
 * units, applicable range and tolerance; every value is keyed by a named band
 * test. The live generator keeps its seeded legacy path; these tables are the
 * calibrated targets used by the band tests and scenario toggles.
 */
import { gamma } from '../core/rng.ts';
// @lat: [[weather#Weather and climate#Daily weather]]
export const CALIBRATED_WEATHER_SOURCE = {
  source: 'NOAA NCEI USW00014933 / IEM AMW as supplied in Plan 29',
  edition: '1991-2020 normals; 2024/2025 & 2025/2026 calibrated build',
  applicableRange: 'Ames/ISU Agronomy Farm, Story County, Iowa',
  tolerancePct: 10,
} as const;

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards]]
/** Ames/ISU Agronomy Farm station anchor (Plan 29 §D). */
export const AMES_ANCHOR = {
  stationIds: ['USW00014933', 'AMW'],
  latitudeDeg: 42.03,
  longitudeDeg: -93.62,
  normalsPeriod: '1991-2020',
  annualPrecipitationMm: 959.0,
  annualPrecipitationIn: 37.75,
  meanTemperatureC: 9.2,
  meanTemperatureF: 48.6,
  wetDaysPerYear: 101.8,
  solarMjPerM2PerDay: 15.3,
  et0MmPerDay: 3.2,
  wetDayThresholdMm: 0.25,
} as const;

/** Live monthly normals totals reported for gap analysis, not calibrated. */
export const LIVE_NORMAL_ANNUAL_PRECIP_MM = [
  25, 25, 45, 80, 105, 115, 100, 100, 80, 60, 40, 30,
].reduce((total, value) => total + value, 0);

/** Difference between the calibrated annual normal and the live total. */
export function amesPrecipitationAnchorGapMm(): number {
  return AMES_ANCHOR.annualPrecipitationMm - LIVE_NORMAL_ANNUAL_PRECIP_MM;
}

/** Signed gap between a realized/running-mean solar total and the Ames anchor. */
export function amesSolarAnchorGapMm(liveMeanSolarMj: number): number {
  if (!Number.isFinite(liveMeanSolarMj)) {
    throw new RangeError('live mean solar must be finite');
  }
  return liveMeanSolarMj - AMES_ANCHOR.solarMjPerM2PerDay;
}

const DAYS_PER_SEASON = 365;

/**
 * Realized-minus-expected precipitation gap pro-rated to a season day.
 *
 * The live generator's monthly normals total 805 mm while the Ames station
 * anchor totals 959 mm, so measuring realized rain against the Ames anchor made
 * a normal year read ~154 mm "behind" by construction. The expectation here is
 * the live normal (the same basis the generator draws from); the Ames anchor
 * stays available as a separate published comparison.
 */
export function amesPrecipitationAnchorGapForSeason(
  realizedPrecipMm: number,
  dayOfYear: number,
): number {
  if (!Number.isFinite(realizedPrecipMm)) {
    throw new RangeError('realized precipitation must be finite');
  }
  if (!Number.isSafeInteger(dayOfYear) || dayOfYear < 1 || dayOfYear > 365) {
    throw new RangeError('season day must be an integer within 1-365');
  }
  const expected = LIVE_NORMAL_ANNUAL_PRECIP_MM * (dayOfYear / DAYS_PER_SEASON);
  return realizedPrecipMm - expected;
}

/**
 * Signed gap between realized season precipitation and the pro-rated Ames
 * station anchor (959 mm/yr), independent of the live-normal basis.
 */
export function amesAnchorGapForSeason(
  realizedPrecipMm: number,
  dayOfYear: number,
): number {
  if (!Number.isFinite(realizedPrecipMm)) {
    throw new RangeError('realized precipitation must be finite');
  }
  if (!Number.isSafeInteger(dayOfYear) || dayOfYear < 1 || dayOfYear > 365) {
    throw new RangeError('season day must be an integer within 1-365');
  }
  const expected =
    AMES_ANCHOR.annualPrecipitationMm * (dayOfYear / DAYS_PER_SEASON);
  return realizedPrecipMm - expected;
}

/** Maps a catalog climate-regime kind onto the wet/normal/dry draw label. */
export function weatherRegimeForClimateKind(
  kind: string | undefined,
): WeatherRegime {
  if (kind === 'drought' || kind === 'heat') return 'dry';
  if (kind === 'wet' || kind === 'cool') return 'wet';
  return 'normal';
}

// --- Season coherence ----------------------------------------------------

/** Meteorological seasons used by the wet/dry transition table. */
export type MeteorologicalSeason = 'MAM' | 'JJA' | 'SON' | 'DJF';

/** Maps a calendar month (1-12) to its meteorological season. */
export function meteorologicalSeasonForMonth(
  month: number,
): MeteorologicalSeason {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('month must be an integer from 1 to 12');
  }
  if (month >= 3 && month <= 5) return 'MAM';
  if (month >= 6 && month <= 8) return 'JJA';
  if (month >= 9 && month <= 11) return 'SON';
  return 'DJF';
}

/**
 * Classified dry/wet regime labels used in coherence checks. A whiplash is a
 * dry-to-wet-to-dry or wet-to-dry-to-wet flip across adjacent years, which is
 * prohibited by the season-coherence requirement (Plan 29 §0).
 */
export type WeatherRegime = 'wet' | 'normal' | 'dry';

/** True when three adjacent regimes form a drought-flood-drought whiplash. */
export function isWhiplashSequence(regimes: readonly WeatherRegime[]): boolean {
  for (let index = 2; index < regimes.length; index += 1) {
    const first = regimes[index - 2];
    const middle = regimes[index - 1];
    const last = regimes[index];
    if (first === undefined || middle === undefined || last === undefined) {
      continue;
    }
    if (first === middle || middle === last) continue;
    if (middle === 'normal') continue;
    if (first === 'dry' && middle === 'wet' && last === 'dry') return true;
    if (first === 'wet' && middle === 'dry' && last === 'wet') return true;
  }
  return false;
}

/** Rejects whiplash sequences deterministically for a given regime list. */
export function coherentRegimeSequence(
  regimes: readonly WeatherRegime[],
): readonly WeatherRegime[] {
  if (!isWhiplashSequence(regimes)) return regimes;
  const result: WeatherRegime[] = [];
  for (const regime of regimes) {
    if (
      result.length >= 2 &&
      isWhiplashSequence([...result.slice(-2), regime])
    ) {
      result.push('normal');
    } else {
      result.push(regime);
    }
  }
  return result;
}

// --- Wet/dry Markov transitions ------------------------------------------

/**
 * Wet/dry Markov transitions for days at or above the 0.25 mm wet-day
 * threshold (Plan 29 §D). The source table (plans/new_info.md, Ames/ISU
 * 1991–2020 daily normals) states P(W|D) and P(W|W) in that order:
 * spring P(W|D)=0.26 / P(W|W)=0.48, summer 0.21/0.42, autumn 0.18/0.39,
 * winter 0.15/0.35. Wet days are therefore persistent (wetAfterWet above
 * wetAfterDry). The previous table read the pairs in the opposite order,
 * making spells anti-persistent; this table matches the published source.
 */
export const WET_DRY_MARKOV: Readonly<
  Record<
    MeteorologicalSeason,
    { readonly wetAfterWet: number; readonly wetAfterDry: number }
  >
> = {
  MAM: { wetAfterWet: 0.48, wetAfterDry: 0.26 },
  JJA: { wetAfterWet: 0.42, wetAfterDry: 0.21 },
  SON: { wetAfterWet: 0.39, wetAfterDry: 0.18 },
  DJF: { wetAfterWet: 0.35, wetAfterDry: 0.15 },
};

// @lat: [[weather#Weather and climate#Climate regimes]]
export const WET_REGIME_PROBABILITY_MULTIPLIER: Readonly<
  Record<WeatherRegime, number>
> = {
  dry: 0.65,
  normal: 1,
  wet: 1.35,
};

/** Probability of a wet day given the previous day's wet/dry state. */
export function wetProbability(
  season: MeteorologicalSeason,
  previousDayWet: boolean,
  regime: WeatherRegime = 'normal',
): number {
  const transition = WET_DRY_MARKOV[season];
  if (transition === undefined) {
    throw new RangeError(`unknown meteorological season: ${String(season)}`);
  }
  const base = previousDayWet ? transition.wetAfterWet : transition.wetAfterDry;
  return Math.max(
    0,
    Math.min(1, base * (WET_REGIME_PROBABILITY_MULTIPLIER[regime] ?? 1)),
  );
}

/**
 * Long-run fraction of wet days implied by a season's Markov transitions.
 * Used to scale Gamma wet-day amounts to the published monthly normals while
 * keeping the calibrated heavy-tailed amount distribution.
 */
export function wetDayStationaryProbability(
  season: MeteorologicalSeason,
): number {
  const transition = WET_DRY_MARKOV[season];
  if (transition === undefined) {
    throw new RangeError(`unknown meteorological season: ${String(season)}`);
  }
  const denominator = transition.wetAfterDry + (1 - transition.wetAfterWet);
  return denominator === 0 ? 0 : transition.wetAfterDry / denominator;
}

// --- Precipitation amounts ------------------------------------------------

/**
 * Precipitation Gamma parameters (Plan 29 §D): summer convective shape k and
 * scale theta in mm; spring stratiform shape and scale in mm. Gamma mean is
 * k * theta; shape below one concentrates probability near zero.
 */
export const PRECIPITATION_GAMMA = {
  summerConvective: { shape: 0.65, scaleMm: 18.2 },
  springStratiform: { shape: 0.88, scaleMm: 9.5 },
} as const;

/** Mean daily wet-day amount implied by a Gamma band, mm. */
export function precipitationGammaMeanMm(
  band: keyof typeof PRECIPITATION_GAMMA,
): number {
  const parameters = PRECIPITATION_GAMMA[band];
  return parameters.shape * parameters.scaleMm;
}

/** Selects the calibrated Gamma amount band for a calendar month (1-12). */
export function precipitationBandForMonth(
  month: number,
): keyof typeof PRECIPITATION_GAMMA {
  const season = meteorologicalSeasonForMonth(month);
  return season === 'JJA' ? 'summerConvective' : 'springStratiform';
}

/**
 * Seeded Gamma wet-day amount in mm. Identical (seed, day) pairs always draw
 * the same amount, so weather stays reproducible by seed and day.
 */
export function gammaPrecipMm(
  band: keyof typeof PRECIPITATION_GAMMA,
  seed: string,
  day: number,
): number {
  const parameters = PRECIPITATION_GAMMA[band];
  if (parameters === undefined) {
    throw new RangeError(`unknown precipitation band: ${String(band)}`);
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be an integer from 1 to 365');
  }
  return gamma(
    parameters.shape,
    parameters.scaleMm,
    seed,
    'weather',
    day,
    'precip-gamma',
    0,
  );
}

// --- Spatial correlation --------------------------------------------------

// @lat: [[weather#Weather and climate#Field weather]]
/** Countywide spatial correlation targets (Plan 29 §D). */
export const SPATIAL_WEATHER_CORRELATION = {
  minimumTemperatureCorrelation: 0.98,
  minimumSolarCorrelation: 0.98,
  convectiveRainDecayKm: 8.5,
} as const;

/** Convective-rain correlation at a distance: r(d) = exp(-d / 8.5 km). */
export function convectiveRainCorrelation(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new RangeError('distance must be finite and non-negative');
  }
  return Math.exp(
    -distanceKm / SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm,
  );
}

/** True when temperature and solar correlations clear the countywide band. */
export function spatialCorrelationPasses(
  temperatureCorrelation: number,
  solarCorrelation: number,
): boolean {
  return (
    temperatureCorrelation >=
      SPATIAL_WEATHER_CORRELATION.minimumTemperatureCorrelation &&
    solarCorrelation >= SPATIAL_WEATHER_CORRELATION.minimumSolarCorrelation
  );
}

export function assertSpatialWeatherCorrelationFloors(): void {
  const floors = SPATIAL_WEATHER_CORRELATION;
  const samePoint = convectiveRainCorrelation(0);
  if (
    floors.minimumTemperatureCorrelation < 0.98 ||
    floors.minimumSolarCorrelation < 0.98 ||
    !spatialCorrelationPasses(samePoint, samePoint)
  ) {
    throw new RangeError(
      'countywide temperature/solar correlation floors drifted',
    );
  }
}

// --- Extremes and return intervals --------------------------------------

/** A calibrated extreme: trigger, return interval and severity bands. */
export interface CalibratedExtreme {
  readonly id: string;
  readonly trigger: string;
  readonly returnIntervalYears: { readonly min: number; readonly max: number };
  readonly severityBands: Readonly<Record<string, readonly [number, number]>>;
  readonly source: string;
  readonly liveTrigger?: {
    readonly kind:
      | 'hot-day-streak'
      | 'wind-band'
      | 'inundation-band'
      | 'unmodelled';
    readonly note: string;
  };
  readonly aspirational?: true;
}

// @lat: [[events-markets#Markets and risks#Events]]
/**
 * Calibrated extremes and impact bands (Plan 29 §D). Return intervals are
 * 1-in-N years; severity bands are fractional yield/loss/mortality impacts.
 * Source: Story County / central Iowa calibrated build, editions 2024/2025 &
 * 2025/2026; tolerance on intervals ±1 year, on severity ±0.05. Each extreme
 * is keyed by a named band test.
 */
export const CALIBRATED_EXTREMES: readonly CalibratedExtreme[] = [
  {
    id: 'derecho',
    trigger: 'wind over 75 mph',
    returnIntervalYears: { min: 15, max: 20 },
    severityBands: {
      cornYieldLoss: [0.3, 0.7],
      harvestSpeedLoss: [0.6, 0.6],
      outageDays: [5, 14],
    },
    source: 'Plan 29 §D derecho band',
    liveTrigger: {
      kind: 'wind-band',
      note: 'derived wind band within the generator envelope, not the declared 75 mph',
    },
    aspirational: true,
  },
  {
    id: 'major_flood',
    trigger: 'over 48-hour inundation',
    returnIntervalYears: { min: 10, max: 15 },
    severityBands: {
      lowlandYieldLoss: [1, 1],
      zeroTrafficabilityDays: [14, 21],
    },
    source: 'Plan 29 §D flood band',
    liveTrigger: {
      kind: 'inundation-band',
      note: 'seeded 48-hour rain plus saturated-soil band gates the annual flood roll; not the declared hydrological inundation model',
    },
    aspirational: true,
  },
  {
    id: 'severe_drought',
    trigger: 'PDSI below -3.5',
    returnIntervalYears: { min: 10, max: 10 },
    severityBands: { yieldLoss: [0.4, 0.6] },
    source: 'Plan 29 §D drought band',
  },
  {
    id: 'heat_dome',
    trigger: 'above 35 C for at least 5 July days',
    returnIntervalYears: { min: 6, max: 6 },
    severityBands: {
      cornPollinationLossPerDay: [0.05, 0.1],
      livestockHeatMortality: [0.015, 0.015],
    },
    source: 'Plan 29 §D heat-dome band',
    liveTrigger: {
      kind: 'hot-day-streak',
      note: '32 C hot-day streak for 5 July days injected into armed years, not the declared 35 C for 5 days',
    },
    aspirational: true,
  },
  {
    id: 'severe_hail',
    trigger: 'hail over 1.5 in at swath scale',
    returnIntervalYears: { min: 3, max: 3 },
    severityBands: { stageDependentLoss: [0.4, 1] },
    source: 'Plan 29 §D hail band',
  },
  {
    id: 'late_spring_frost',
    trigger: 'below -2.2 C after May 10',
    returnIntervalYears: { min: 12, max: 12 },
    severityBands: { emergedSoybeanLoss: [1, 1] },
    source: 'Plan 29 §D late-frost band',
  },
  {
    id: 'early_autumn_freeze',
    trigger: 'below -2.2 C before Sep 25',
    returnIntervalYears: { min: 15, max: 15 },
    severityBands: {
      testWeightLossLbBu: [2, 4],
      harvestMoistureGainPct: [4, 4],
    },
    source: 'Plan 29 §D early-freeze band',
  },
  {
    id: 'blizzard',
    trigger: 'snow over 12 in with wind over 35 mph',
    returnIntervalYears: { min: 4, max: 4 },
    severityBands: {
      haulingHaltDays: [3, 5],
      feedIntakeGain: [0.15, 0.15],
      calfLambColdMortality: [0.02, 0.02],
    },
    source: 'Plan 29 §D blizzard band',
  },
];

export type ExtremeTriggerKind =
  | 'hot-day-streak'
  | 'wind-band'
  | 'inundation-band'
  | 'unmodelled';

export interface ExtremeTriggerBasis {
  readonly id: string;
  readonly declaredTrigger: string;
  readonly liveTriggerKind: ExtremeTriggerKind;
  readonly liveTriggerNote?: string;
  readonly aspirational: boolean;
}

/** Resolves an extreme's declared trigger and its live trigger basis. */
export function extremeTriggerBasis(id: string): ExtremeTriggerBasis {
  const extreme = CALIBRATED_EXTREMES.find((item) => item.id === id);
  if (extreme === undefined) {
    throw new RangeError(`unknown calibrated extreme: ${String(id)}`);
  }
  return {
    id: extreme.id,
    declaredTrigger: extreme.trigger,
    liveTriggerKind: extreme.liveTrigger?.kind ?? 'unmodelled',
    ...(extreme.liveTrigger === undefined
      ? {}
      : { liveTriggerNote: extreme.liveTrigger.note }),
    aspirational: extreme.aspirational === true,
  };
}

/** Ids whose declared trigger is unreachable under the live generator. */
export function aspirationalExtremeIds(): readonly string[] {
  return CALIBRATED_EXTREMES.filter((item) => item.aspirational === true).map(
    (item) => item.id,
  );
}

/** Annual occurrence probability at the midpoint of a return interval. */
export function extremeAnnualProbability(extremeId: string): number {
  const extreme = CALIBRATED_EXTREMES.find((item) => item.id === extremeId);
  if (extreme === undefined) {
    throw new RangeError(`unknown calibrated extreme: ${String(extremeId)}`);
  }
  const midpoint =
    (extreme.returnIntervalYears.min + extreme.returnIntervalYears.max) / 2;
  return 1 / midpoint;
}

/** Default extreme pack: every calibrated extreme is live unless disabled. */
export const DEFAULT_ENABLED_EXTREME_PACK: readonly string[] =
  CALIBRATED_EXTREMES.map((extreme) => extreme.id);

/**
 * Catalog event id → calibrated extreme id aliases. The catalog and the
 * calibrated table use different names for the same physical hazard; this map
 * is the single seam that lets the pack gate, the outlook trigger lookup and
 * agent-supplied ids resolve against either spelling.
 */
export const CATALOG_EVENT_TO_EXTREME_ID: Readonly<Record<string, string>> = {
  drought: 'severe_drought',
  flood: 'major_flood',
  frost: 'late_spring_frost',
  hail: 'severe_hail',
};

/** Calibrated extreme id → primary catalog event id. */
export const EXTREME_ID_TO_CATALOG_EVENT: Readonly<Record<string, string>> = {
  severe_drought: 'severe_drought',
  major_flood: 'flood',
  late_spring_frost: 'frost',
  severe_hail: 'hail',
  derecho: 'derecho',
  blizzard: 'blizzard',
  heat_dome: 'heat_dome',
  early_autumn_freeze: 'early_autumn_freeze',
};

/**
 * Resolves a catalog event id (or a calibrated id) to the calibrated extreme
 * id. Returns undefined for hazards that are not calibrated extremes.
 */
export function calibratedExtremeIdForCatalogEvent(
  catalogEventId: string,
): string | undefined {
  const alias = CATALOG_EVENT_TO_EXTREME_ID[catalogEventId];
  if (alias !== undefined) return alias;
  return CALIBRATED_EXTREMES.some((extreme) => extreme.id === catalogEventId)
    ? catalogEventId
    : undefined;
}

/** Resolves either a catalog event id or a calibrated id to a calibrated id. */
export function resolveCalibratedExtremeId(
  inputId: string,
): string | undefined {
  return calibratedExtremeIdForCatalogEvent(inputId);
}

/** Resolves a calibrated extreme id to its primary catalog event id. */
export function catalogEventIdForExtreme(
  extremeId: string,
): string | undefined {
  return EXTREME_ID_TO_CATALOG_EVENT[extremeId];
}

/** Heavier extremes are opt-in; only listed ids are enabled in an extreme pack. */
export function extremeEnabled(
  extremeId: string,
  enabledExtremePack: readonly string[],
): boolean {
  return enabledExtremePack.includes(extremeId);
}

/**
 * True when a catalog event is a calibrated extreme whose pack entry is
 * disabled. Non-extreme hazards are never pack-gated.
 */
export function catalogEventDisabledByPack(
  catalogEventId: string,
  enabledExtremePack: readonly string[],
): boolean {
  const extremeId = calibratedExtremeIdForCatalogEvent(catalogEventId);
  return (
    extremeId !== undefined && !extremeEnabled(extremeId, enabledExtremePack)
  );
}

/** Midpoint of a named severity band for an extreme. */
export function extremeSeverityMidpoint(
  extremeId: string,
  bandName: string,
): number {
  const extreme = CALIBRATED_EXTREMES.find((item) => item.id === extremeId);
  const band = extreme?.severityBands[bandName];
  if (band === undefined) {
    throw new RangeError(
      `unknown extreme severity band: ${extremeId}/${bandName}`,
    );
  }
  return (band[0] + band[1]) / 2;
}

export function majorFloodTrafficabilityDays(): number {
  return extremeSeverityMidpoint('major_flood', 'zeroTrafficabilityDays');
}

/**
 * Share of the calibrated major-flood lowland yield loss a field takes, keyed
 * to its soil class: lowland clay (C) takes the full calibrated band, silty
 * (B) half, and upland (A) a quarter. Used by live flood settlement so the
 * `lowlandYieldLoss` band is no longer metadata-only.
 */
export function majorFloodLowlandShare(soilClass?: string): number {
  if (soilClass === undefined) return 0.5;
  if (soilClass.startsWith('C')) return 1;
  if (soilClass.startsWith('B')) return 0.5;
  return 0.25;
}

/** Calibrated major-flood crop quality multiplier for a flooded field. */
export function majorFloodYieldFactor(soilClass?: string): number {
  return Math.max(
    0,
    Math.min(
      1,
      1 -
        extremeSeverityMidpoint('major_flood', 'lowlandYieldLoss') *
          majorFloodLowlandShare(soilClass),
    ),
  );
}

export function majorFloodDurationTicks(ticksPerDay = 4): number {
  if (!Number.isFinite(ticksPerDay) || ticksPerDay <= 0) {
    throw new RangeError('ticks per day must be finite and positive');
  }
  return Math.round(majorFloodTrafficabilityDays() * ticksPerDay);
}

// --- Harvest moisture and drydown ---------------------------------------

// @lat: [[crop-operations#Crop operations#Valuation and moisture]]
/** Crop moisture targets, typical harvest ranges and drydown bands. */
export const CALIBRATED_DRYDOWN = {
  corn: {
    targetMoisturePct: 15.0,
    typicalHarvestMoisturePct: { min: 18, max: 26 },
    fastDrydownPctPerDay: { min: 0.5, max: 0.75 },
    slowDrydownPctPerDay: { min: 0.1, max: 0.2 },
    fastVpdThresholdKpa: 1.2,
    slowVpdThresholdKpa: 0.4,
    slowTemperatureC: 10,
  },
  soybean: {
    targetMoisturePct: 13.0,
    // Mirrors catalog/data/grain-handling.json so the agent-visible typical
    // band and the settlement EMC input agree; 11% stays the shatter gate.
    typicalHarvestMoisturePct: { min: 13, max: 18 },
    emcDropPctPerSixLowRhHours: { min: 2, max: 4 },
    shatterBuPerAcrePerPctBelow: 0.5,
    shatterThresholdMoisturePct: 11.0,
    // Provisional: the plan specifies 6 low-RH hours without an RH cutoff,
    // so the EMC helper takes hours directly; 40% RH is a documented
    // interpolation, not a calibrated value.
    lowRhPct: 40,
  },
} as const;

/** Drydown rate in %/day under a temperature and VPD regime. */
export function calibratedDrydownRatePctPerDay(
  crop: 'corn',
  temperatureC: number,
  vpdKpa: number,
): number {
  if (!Number.isFinite(temperatureC) || !Number.isFinite(vpdKpa)) {
    throw new RangeError('temperature and VPD must be finite');
  }
  const band = CALIBRATED_DRYDOWN[crop];
  const slow =
    (band.slowDrydownPctPerDay.min + band.slowDrydownPctPerDay.max) / 2;
  const fast =
    (band.fastDrydownPctPerDay.min + band.fastDrydownPctPerDay.max) / 2;
  if (
    temperatureC < band.slowTemperatureC ||
    vpdKpa < band.slowVpdThresholdKpa
  ) {
    return slow;
  }
  if (vpdKpa > band.fastVpdThresholdKpa) return fast;
  const fraction =
    (vpdKpa - band.slowVpdThresholdKpa) /
    (band.fastVpdThresholdKpa - band.slowVpdThresholdKpa);
  return slow + fraction * (fast - slow);
}

/** Soybean moisture after a period of low-RH EMC tracking. */
export function soybeanEmcMoisturePct(
  startingMoisturePct: number,
  lowRhHours: number,
): number {
  if (!Number.isFinite(startingMoisturePct)) {
    throw new RangeError('starting moisture must be finite');
  }
  if (!Number.isFinite(lowRhHours) || lowRhHours < 0) {
    throw new RangeError('low-RH hours must be finite and non-negative');
  }
  const midpointDropPct =
    (CALIBRATED_DRYDOWN.soybean.emcDropPctPerSixLowRhHours.min +
      CALIBRATED_DRYDOWN.soybean.emcDropPctPerSixLowRhHours.max) /
    2;
  return Math.max(0, startingMoisturePct - (midpointDropPct / 6) * lowRhHours);
}

/** Soybean shatter loss in bu/ac below the 11.0% moisture threshold. */
export function soybeanShatterBushelsPerAcre(moisturePct: number): number {
  if (!Number.isFinite(moisturePct)) {
    throw new RangeError('moisture must be finite');
  }
  return (
    Math.max(
      0,
      CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct - moisturePct,
    ) * CALIBRATED_DRYDOWN.soybean.shatterBuPerAcrePerPctBelow
  );
}
