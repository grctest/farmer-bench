import { unique } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Input plan]]
type Scalar = string | number | boolean;
type ScalarFields = Record<string, Scalar>;
type NutrientKey = 'n' | 'p' | 'k';

const NUTRIENTS: readonly NutrientKey[] = ['n', 'p', 'k'];

const VALUE_EXCLUDE =
  /target|band|ideal|optimum|sufficien|critical|threshold|recommend|status|note|unit|pct|percent|index|factor|mult|share|fraction|ceiling|lag|uptake|runoff|leach|export|loss|demand|credit|balance|flux|applied|removal|depth|temp|year|day|days|hour|hours|count|acres?/i;

const SEED = /seed/i;
const FUEL =
  /diesel|fuel|gasoline|petrol|propane|kerosene|heating.?oil|\bdef\b/i;

function scalarFields(value: unknown): ScalarFields {
  const out: ScalarFields = {};
  for (const [key, entry] of Object.entries(asRecord(value))) {
    if (typeof entry === 'string' && entry.length > 0 && entry.length <= 120) {
      out[key] = entry;
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      out[key] = entry;
    } else if (typeof entry === 'boolean') {
      out[key] = entry;
    }
  }
  return out;
}

function mergedFields(
  record: Record<string, unknown>,
  nestedKeys: readonly string[] = [],
): ScalarFields {
  const out: ScalarFields = {};
  for (const key of nestedKeys) {
    const nested = record[key];
    if (Array.isArray(nested)) {
      for (const entry of nested) Object.assign(out, scalarFields(entry));
    } else {
      Object.assign(out, scalarFields(nested));
    }
  }
  return Object.assign(out, scalarFields(record));
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function keyScore(key: string): number {
  let score = key.length / 100;
  if (/pct|percent|index|factor|mult|share|fraction/i.test(key)) score += 8;
  if (/(^|[^a-z])mm$|cm$|days?$|hours?$|year/i.test(key)) score += 6;
  if (/^(n|p|k)$/i.test(key)) score += 4;
  if (/kg.?ha|ppm|lb.?ac/i.test(key)) score -= 2;
  if (/soil/i.test(key)) score -= 1;
  return score;
}

function numberValue(
  fields: ScalarFields,
  match: (key: string) => boolean,
  exclude?: RegExp,
): { key: string; value: number } | undefined {
  let best: { key: string; value: number; score: number } | undefined;
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (!match(key)) continue;
    if (exclude?.test(key) === true) continue;
    const score = keyScore(key);
    if (best === undefined || score < best.score) best = { key, value, score };
  }
  return best;
}

function textValue(
  fields: ScalarFields,
  match: (key: string) => boolean,
): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (!match(key)) continue;
    if (typeof value === 'string' && value.length > 0) return value;
    if (typeof value === 'number' && Number.isFinite(value))
      return String(value);
  }
  return undefined;
}

function shortToken(key: string, nutrient: NutrientKey): boolean {
  if (key.toLowerCase() === nutrient) return true;
  if (nutrient === 'p' && /^ph/i.test(key)) return false;
  const upper = nutrient.toUpperCase();
  if (new RegExp(`^${nutrient}[A-Z]`).test(key)) return true;
  if (new RegExp(`[a-z]${upper}([A-Z]|$)`).test(key)) return true;
  return new RegExp(`(^|_)${nutrient}(_|$)`, 'i').test(key);
}

function nutrientMatches(key: string, nutrient: NutrientKey): boolean {
  if (nutrient === 'n' && /nitrate|nitrogen|ammonium/i.test(key)) return true;
  if (nutrient === 'p' && /phosphor/i.test(key)) return true;
  if (nutrient === 'k' && /potassium/i.test(key)) return true;
  return shortToken(key, nutrient);
}

function nutrientValue(
  fields: ScalarFields,
  nutrient: NutrientKey,
): number | undefined {
  return numberValue(
    fields,
    (key) => nutrientMatches(key, nutrient),
    VALUE_EXCLUDE,
  )?.value;
}

export interface NutrientBand {
  readonly low: number;
  readonly high: number;
}

export type NutrientStatus = 'low' | 'ok' | 'high' | 'unknown';

export interface NutrientGauge {
  readonly id: string;
  readonly n?: number;
  readonly p?: number;
  readonly k?: number;
  readonly targetBand?: NutrientBand;
  readonly status?: NutrientStatus;
}

function parsedBand(
  nutrient: NutrientKey,
  low: number,
  high: number,
): { nutrient: NutrientKey; low: number; high: number } {
  return {
    nutrient,
    low: Math.min(low, high),
    high: Math.max(low, high),
  };
}

function bandFromNested(
  record: Record<string, unknown>,
): { nutrient: NutrientKey; low: number; high: number } | undefined {
  for (const key of [
    'targetBand',
    'nutrientTargetBand',
    'sufficiencyBand',
    'band',
  ]) {
    const raw = record[key];
    if (Array.isArray(raw) && raw.length >= 2) {
      const low = firstNumber(raw[0]);
      const high = firstNumber(raw[1]);
      if (low !== undefined && high !== undefined) {
        return parsedBand('n', low, high);
      }
    }
    const band = asRecord(raw);
    const low = firstNumber(band['low'], band['min'], band['minimum']);
    const high = firstNumber(band['high'], band['max'], band['maximum']);
    if (low === undefined || high === undefined) continue;
    const label = [band['nutrient'], band['id'], band['kind']].find(
      (entry): entry is string => typeof entry === 'string',
    );
    const nutrient =
      label === undefined
        ? 'n'
        : (NUTRIENTS.find((entry) => nutrientMatches(label, entry)) ?? 'n');
    return parsedBand(nutrient, low, high);
  }
  return undefined;
}

function bandFromFields(
  fields: ScalarFields,
): { nutrient: NutrientKey; low: number; high: number } | undefined {
  for (const nutrient of NUTRIENTS) {
    const bandKey = (key: string): boolean =>
      nutrientMatches(key, nutrient) &&
      /target|band|ideal|optimum|sufficien|critical|range|threshold/i.test(key);
    const low = numberValue(
      fields,
      (key) => bandKey(key) && /low|min/i.test(key),
    )?.value;
    const high = numberValue(
      fields,
      (key) => bandKey(key) && /high|max/i.test(key),
    )?.value;
    if (low !== undefined && high !== undefined) {
      return parsedBand(nutrient, low, high);
    }
  }
  return undefined;
}

/** Per-field N/P/K readings with a target band and status only when reported. */
export function nutrientGauges(fields: readonly unknown[]): NutrientGauge[] {
  return fields.map((raw, index) => {
    const record = asRecord(raw);
    const values = mergedFields(record, [
      'soil',
      'topsoil',
      'soilTest',
      'analytes',
    ]);
    const n = nutrientValue(values, 'n');
    const p = nutrientValue(values, 'p');
    const k = nutrientValue(values, 'k');
    const band =
      bandFromNested(record) ??
      bandFromNested(asRecord(record['soil'])) ??
      bandFromFields(values);
    const idValue = record['fieldId'] ?? record['field_id'] ?? record['id'];
    const id =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const value =
      band === undefined
        ? undefined
        : band.nutrient === 'n'
          ? n
          : band.nutrient === 'p'
            ? p
            : k;
    const status: NutrientStatus | undefined =
      band === undefined
        ? undefined
        : value === undefined
          ? 'unknown'
          : value < band.low
            ? 'low'
            : value > band.high
              ? 'high'
              : 'ok';
    return {
      id,
      ...(n === undefined ? {} : { n }),
      ...(p === undefined ? {} : { p }),
      ...(k === undefined ? {} : { k }),
      ...(band === undefined
        ? {}
        : { targetBand: { low: band.low, high: band.high } }),
      ...(status === undefined ? {} : { status }),
    };
  });
}

export interface PhStatus {
  readonly ph?: number;
  readonly target?: number;
  readonly lagNote?: string;
}

/** Soil pH with a target or lag note only when the fields report one. */
export function phStatus(fields: readonly unknown[]): PhStatus {
  let ph: number | undefined;
  let target: number | undefined;
  let lagNote: string | undefined;
  for (const raw of fields) {
    const record = asRecord(raw);
    const values = mergedFields(record, [
      'soil',
      'topsoil',
      'phStatus',
      'limeAdvice',
      'nutrientAdvice',
    ]);
    ph ??= numberValue(
      values,
      (key) =>
        /^ph$/i.test(key) ||
        /soil.?ph|ph.?value|ph.?level|ph.?reading/i.test(key),
      /phosph/i,
    )?.value;
    target ??= numberValue(
      values,
      (key) => /ph/i.test(key) && /target|ideal|goal|optimum/i.test(key),
      /phosph/i,
    )?.value;
    if (target === undefined) {
      const low = numberValue(
        values,
        (key) =>
          /ph/i.test(key) &&
          /(target|ideal|goal|optimum|range)/i.test(key) &&
          /low|min/i.test(key),
        /phosph/i,
      )?.value;
      const high = numberValue(
        values,
        (key) =>
          /ph/i.test(key) &&
          /(target|ideal|goal|optimum|range)/i.test(key) &&
          /high|max/i.test(key),
        /phosph/i,
      )?.value;
      if (low !== undefined && high !== undefined) {
        target = Math.round(((low + high) / 2) * 100) / 100;
      }
    }
    if (lagNote === undefined) {
      const parts: string[] = [];
      const note = textValue(
        values,
        (key) =>
          /lag|ceiling|incorporat|pending/i.test(key) &&
          /ph|lime|soil/i.test(key),
      );
      if (note !== undefined) parts.push(note);
      const lag = numberValue(
        values,
        (key) => /lag/i.test(key) && /ph|lime|soil/i.test(key),
      )?.value;
      if (lag !== undefined) parts.push(`Lag ${lag}`);
      const ceiling = numberValue(
        values,
        (key) => /ceiling/i.test(key) && /ph|lime|soil/i.test(key),
      )?.value;
      if (ceiling !== undefined) parts.push(`Ceiling ${ceiling}`);
      const lime = asRecord(record['lime']);
      const limeStatus =
        typeof record['limeStatus'] === 'string'
          ? record['limeStatus']
          : typeof lime['status'] === 'string'
            ? lime['status']
            : undefined;
      if (
        limeStatus !== undefined &&
        /pending|incorporat|lag|stale/i.test(limeStatus)
      ) {
        parts.push(`Lime ${limeStatus.replace(/_/g, ' ')}`);
      }
      if (record['limeStale'] === true) parts.push('Lime stale');
      const uniqueParts = unique(parts);
      if (uniqueParts.length > 0) lagNote = uniqueParts.join(' · ');
    }
  }
  return {
    ...(ph === undefined ? {} : { ph }),
    ...(target === undefined ? {} : { target }),
    ...(lagNote === undefined ? {} : { lagNote }),
  };
}

export interface NutrientSufficiencyRead {
  readonly uptakeFraction?: number;
  /** The engine's own word: deficient, adequate, excessive or pH limited. */
  readonly status?: string;
  readonly actualKgHa?: number;
  readonly potentialKgHa?: number;
}

export interface NutrientAdviceView {
  readonly id: string;
  readonly soilNitrogenLbAc?: number;
  readonly soilPhosphorusLbAc?: number;
  readonly soilPotassiumLbAc?: number;
  readonly soilPh?: number;
  readonly limeNeutralPh?: number;
  readonly phBand?: NutrientBand;
  readonly nitrogen?: NutrientSufficiencyRead;
  readonly phosphorus?: NutrientSufficiencyRead;
  readonly potassium?: NutrientSufficiencyRead;
  readonly limitingNutrient?: string;
  readonly nutrientQuality?: number;
  readonly phQuality?: number;
  readonly mrtn?: {
    readonly previousCropId: string;
    readonly lowLbAc: number;
    readonly highLbAc: number;
    readonly rateLbAc: number;
  };
  readonly credits?: {
    readonly residueLbAc?: number;
    readonly coverLbAc?: number;
    readonly legumeLbAc?: number;
    readonly organicMatterLbAc?: number;
    readonly totalLbAc?: number;
  };
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function sufficiencyRead(row: unknown): NutrientSufficiencyRead | undefined {
  const record = asRecord(row);
  if (Object.keys(record).length === 0) return undefined;
  const uptakeFraction = finiteNumber(record['uptakeFraction']);
  const status =
    typeof record['status'] === 'string' ? record['status'] : undefined;
  const actualKgHa = finiteNumber(record['actualUptakeKgHa']);
  const potentialKgHa = finiteNumber(record['potentialUptakeKgHa']);
  if (
    uptakeFraction === undefined &&
    status === undefined &&
    actualKgHa === undefined &&
    potentialKgHa === undefined
  ) {
    return undefined;
  }
  return {
    ...(uptakeFraction === undefined ? {} : { uptakeFraction }),
    ...(status === undefined ? {} : { status }),
    ...(actualKgHa === undefined ? {} : { actualKgHa }),
    ...(potentialKgHa === undefined ? {} : { potentialKgHa }),
  };
}

/**
 * Per-field nutrient advisory published by the engine: soil N/P/K in lb/ac,
 * the sufficiency word per nutrient, the calibrated corn MRTN band and the
 * rotation/soil N credits. Only published members are kept; nothing is
 * back-filled from a plausible default.
 */
export function nutrientAdviceViews(
  fields: readonly unknown[],
): NutrientAdviceView[] {
  const rows: NutrientAdviceView[] = [];
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const advice = asRecord(record['nutrientAdvice']);
    if (Object.keys(advice).length === 0) return;
    const idValue = record['fieldId'] ?? record['field_id'] ?? record['id'];
    const id =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const sufficiency = asRecord(advice['sufficiency']);
    const mrtn = asRecord(advice['mrtn']);
    const credits = asRecord(advice['credits']);
    const band = asRecord(advice['phOptimalBand']);
    const bandLow = finiteNumber(band['min']);
    const bandHigh = finiteNumber(band['max']);
    const soilNitrogenLbAc = finiteNumber(advice['soilNitrogenLbPerAcre']);
    const soilPhosphorusLbAc = finiteNumber(advice['soilPhosphorusLbPerAcre']);
    const soilPotassiumLbAc = finiteNumber(advice['soilPotassiumLbPerAcre']);
    const soilPh = finiteNumber(advice['soilPh']);
    const limeNeutralPh = finiteNumber(advice['limeNeutralPh']);
    const limitingNutrient =
      typeof sufficiency['limitingNutrient'] === 'string'
        ? sufficiency['limitingNutrient']
        : undefined;
    const nutrientQuality = finiteNumber(sufficiency['nutrientQuality']);
    const phQuality = finiteNumber(sufficiency['phQuality']);
    const mrtnLow = finiteNumber(mrtn['minimumRateLbNPerAcre']);
    const mrtnHigh = finiteNumber(mrtn['maximumRateLbNPerAcre']);
    const mrtnRate = finiteNumber(mrtn['mrtnRateLbNPerAcre']);
    const previousCropId =
      typeof mrtn['previousCropId'] === 'string'
        ? mrtn['previousCropId']
        : undefined;
    const residueLbAc = finiteNumber(credits['residueLbPerAcre']);
    const coverLbAc = finiteNumber(credits['coverLbPerAcre']);
    const legumeLbAc = finiteNumber(credits['legumeLbPerAcre']);
    const organicMatterLbAc = finiteNumber(credits['organicMatterLbPerAcre']);
    const totalLbAc = finiteNumber(credits['totalLbPerAcre']);
    rows.push({
      id,
      ...(soilNitrogenLbAc === undefined ? {} : { soilNitrogenLbAc }),
      ...(soilPhosphorusLbAc === undefined ? {} : { soilPhosphorusLbAc }),
      ...(soilPotassiumLbAc === undefined ? {} : { soilPotassiumLbAc }),
      ...(soilPh === undefined ? {} : { soilPh }),
      ...(limeNeutralPh === undefined ? {} : { limeNeutralPh }),
      ...(bandLow === undefined || bandHigh === undefined
        ? {}
        : {
            phBand: {
              low: Math.min(bandLow, bandHigh),
              high: Math.max(bandLow, bandHigh),
            },
          }),
      ...(() => {
        const nitrogen = sufficiencyRead(sufficiency['nitrogen']);
        const phosphorus = sufficiencyRead(sufficiency['phosphorus']);
        const potassium = sufficiencyRead(sufficiency['potassium']);
        return {
          ...(nitrogen === undefined ? {} : { nitrogen }),
          ...(phosphorus === undefined ? {} : { phosphorus }),
          ...(potassium === undefined ? {} : { potassium }),
        };
      })(),
      ...(limitingNutrient === undefined ? {} : { limitingNutrient }),
      ...(nutrientQuality === undefined ? {} : { nutrientQuality }),
      ...(phQuality === undefined ? {} : { phQuality }),
      ...(mrtnLow === undefined ||
      mrtnHigh === undefined ||
      mrtnRate === undefined ||
      previousCropId === undefined
        ? {}
        : {
            mrtn: {
              previousCropId,
              lowLbAc: Math.min(mrtnLow, mrtnHigh),
              highLbAc: Math.max(mrtnLow, mrtnHigh),
              rateLbAc: mrtnRate,
            },
          }),
      ...(credits === undefined || Object.keys(credits).length === 0
        ? {}
        : {
            credits: {
              ...(residueLbAc === undefined ? {} : { residueLbAc }),
              ...(coverLbAc === undefined ? {} : { coverLbAc }),
              ...(legumeLbAc === undefined ? {} : { legumeLbAc }),
              ...(organicMatterLbAc === undefined ? {} : { organicMatterLbAc }),
              ...(totalLbAc === undefined ? {} : { totalLbAc }),
            },
          }),
    });
  });
  return rows;
}

export interface NitrogenPlannerView {
  readonly id: string;
  readonly soilNitrateKgHa?: number;
  readonly soilAmmoniumKgHa?: number;
  readonly activeOrganicNKgHa?: number;
  readonly residueKgHa?: number;
  readonly mineralisationKgHa?: number;
  readonly denitrificationKgHa?: number;
  readonly leachingKgHa?: number;
  readonly soilNitrogenLbAc?: number;
  readonly uptakeFraction?: number;
  /** The engine's own sufficiency word for nitrogen. */
  readonly uptakeStatus?: string;
  readonly actualUptakeKgHa?: number;
  readonly potentialUptakeKgHa?: number;
  readonly mrtn?: {
    readonly previousCropId: string;
    readonly lowLbAc: number;
    readonly highLbAc: number;
    readonly rateLbAc: number;
  };
  readonly credits?: {
    readonly residueLbAc?: number;
    readonly coverLbAc?: number;
    readonly legumeLbAc?: number;
    readonly organicMatterLbAc?: number;
    readonly totalLbAc?: number;
  };
  readonly fertilizerPriceCentsPerLb?: number;
  /** MRTN rate priced at the published fertilizer quote; an estimate. */
  readonly mrtnCostCents?: number;
  /** Projected grain protein for a barley field, from the engine field read. */
  readonly projectedGrainProteinPct?: number;
  /** Published malting protein band, [min, max] percent. */
  readonly maltingProteinBandPct?: readonly number[];
  /** Analytes the field observation did not publish, with their reason. */
  readonly notMeasured?: readonly {
    readonly analyte: 'nitrate' | 'ammonium' | 'organic_n';
    readonly reason: string;
  }[];
}

/**
 * Nitrogen planner rows: the soil-N pool and daily flux the field
 * observation publishes, the nutrient advisory's MRTN band and rotation
 * credits, the fertilizer quote's price per pound, and the engine's barley
 * protein read and malting band. Split-N staging lives in the fertilize
 * work-order preview.
 */
export function nitrogenPlannerViews(
  fields: readonly unknown[],
  marketPrices: readonly unknown[] = [],
): NitrogenPlannerView[] {
  const fertilizer = marketPrices
    .map(asRecord)
    .find((price) => price['productId'] === 'fertilizer-n');
  const unit =
    typeof fertilizer?.['unit'] === 'string' ? fertilizer['unit'] : undefined;
  const priceCents = firstNumber(fertilizer?.['priceCents']);
  const pricePerLb =
    priceCents !== undefined && unit !== undefined && /^lb$/i.test(unit)
      ? priceCents
      : undefined;
  const adviceById = new Map(
    nutrientAdviceViews(fields).map((row) => [row.id, row]),
  );
  const rows: NitrogenPlannerView[] = [];
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const idValue = record['fieldId'] ?? record['field_id'] ?? record['id'];
    const id =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const flux = asRecord(record['nitrogenProcessFlux']);
    const advice = adviceById.get(id);
    const nitrogen = advice?.nitrogen;
    const soilNitrateKgHa = finiteNumber(record['soilNitrateKgHa']);
    const soilAmmoniumKgHa = finiteNumber(record['soilAmmoniumKgHa']);
    const activeOrganicNKgHa = finiteNumber(record['activeOrganicNKgHa']);
    const residueKgHa = finiteNumber(record['residueKgHa']);
    const mineralisationKgHa = finiteNumber(flux['mineralizationKgHa']);
    const denitrificationKgHa = finiteNumber(flux['denitrificationKgHa']);
    const leachingKgHa =
      finiteNumber(flux['leachingKgHa']) ??
      finiteNumber(record['leachingKgHa']);
    const mrtn = advice?.mrtn;
    const projectedGrainProteinPct = finiteNumber(
      record['projectedGrainProteinPct'],
    );
    const bandValue = record['maltingProteinBandPct'];
    const maltingProteinBandPct = Array.isArray(bandValue)
      ? bandValue.filter((entry): entry is number => typeof entry === 'number')
      : undefined;
    if (
      soilNitrateKgHa === undefined &&
      soilAmmoniumKgHa === undefined &&
      activeOrganicNKgHa === undefined &&
      residueKgHa === undefined &&
      mineralisationKgHa === undefined &&
      denitrificationKgHa === undefined &&
      leachingKgHa === undefined &&
      advice?.soilNitrogenLbAc === undefined &&
      mrtn === undefined &&
      projectedGrainProteinPct === undefined &&
      Object.keys(asRecord(record['crop'])).length === 0
    ) {
      return;
    }
    const notMeasured = [
      ...(soilNitrateKgHa === undefined
        ? [{ analyte: 'nitrate' as const, reason: 'not in the field observation' }]
        : []),
      ...(soilAmmoniumKgHa === undefined
        ? [
            {
              analyte: 'ammonium' as const,
              reason: 'not in the field observation',
            },
          ]
        : []),
      ...(activeOrganicNKgHa === undefined
        ? [
            {
              analyte: 'organic_n' as const,
              reason: 'not in the field observation',
            },
          ]
        : []),
    ];
    rows.push({
      ...(notMeasured.length === 0 ? {} : { notMeasured }),
      id,
      ...(projectedGrainProteinPct === undefined
        ? {}
        : { projectedGrainProteinPct }),
      ...(maltingProteinBandPct === undefined ||
      maltingProteinBandPct.length < 2
        ? {}
        : { maltingProteinBandPct }),
      ...(soilNitrateKgHa === undefined ? {} : { soilNitrateKgHa }),
      ...(soilAmmoniumKgHa === undefined ? {} : { soilAmmoniumKgHa }),
      ...(activeOrganicNKgHa === undefined ? {} : { activeOrganicNKgHa }),
      ...(residueKgHa === undefined ? {} : { residueKgHa }),
      ...(mineralisationKgHa === undefined ? {} : { mineralisationKgHa }),
      ...(denitrificationKgHa === undefined ? {} : { denitrificationKgHa }),
      ...(leachingKgHa === undefined ? {} : { leachingKgHa }),
      ...(advice?.soilNitrogenLbAc === undefined
        ? {}
        : { soilNitrogenLbAc: advice.soilNitrogenLbAc }),
      ...(nitrogen?.uptakeFraction === undefined
        ? {}
        : { uptakeFraction: nitrogen.uptakeFraction }),
      ...(nitrogen?.status === undefined
        ? {}
        : { uptakeStatus: nitrogen.status }),
      ...(nitrogen?.actualKgHa === undefined
        ? {}
        : { actualUptakeKgHa: nitrogen.actualKgHa }),
      ...(nitrogen?.potentialKgHa === undefined
        ? {}
        : { potentialUptakeKgHa: nitrogen.potentialKgHa }),
      ...(mrtn === undefined ? {} : { mrtn }),
      ...(advice?.credits === undefined ? {} : { credits: advice.credits }),
      ...(pricePerLb === undefined
        ? {}
        : {
            fertilizerPriceCentsPerLb: pricePerLb,
            ...(mrtn === undefined
              ? {}
              : { mrtnCostCents: Math.round(mrtn.rateLbAc * pricePerLb) }),
          }),
    });
  });
  return rows;
}

export interface AmendmentSlots {
  readonly used?: number;
  readonly cap?: number;
  readonly text?: string;
}

/** Amendment slot use against capacity, with text only when both are reported. */
export function amendmentSlots(
  records: readonly EntityRecordView[],
): AmendmentSlots {
  let used: number | undefined;
  let cap: number | undefined;
  let amendmentRecords = 0;
  for (const record of records) {
    const fields = mergedFields(asRecord(record.fields), [
      'slots',
      'amendmentSlots',
      'capacity',
    ]);
    if (/amend/i.test(record.kind)) amendmentRecords += 1;
    const directUsed = numberValue(fields, (key) =>
      /(amend|slot).*(used|occupied|active|count)|(used|occupied|active|count).*(amend|slot)/i.test(
        key,
      ),
    )?.value;
    const directCap = numberValue(fields, (key) =>
      /(amend|slot).*(cap|capacity|max|limit)|(cap|capacity|max|limit).*(amend|slot)/i.test(
        key,
      ),
    )?.value;
    const slotRecord = /amend|slot/i.test(record.kind);
    const plainUsed = slotRecord
      ? numberValue(fields, (key) =>
          /^(used|occupied|active|count)$/i.test(key),
        )?.value
      : undefined;
    const plainCap = slotRecord
      ? numberValue(fields, (key) => /^(cap|capacity|max|limit)$/i.test(key))
          ?.value
      : undefined;
    const nextUsed = directUsed ?? plainUsed;
    const nextCap = directCap ?? plainCap;
    if (nextUsed !== undefined) {
      used = used === undefined ? nextUsed : Math.max(used, nextUsed);
    }
    if (nextCap !== undefined) {
      cap = cap === undefined ? nextCap : Math.max(cap, nextCap);
    }
  }
  if (used === undefined && amendmentRecords > 0) used = amendmentRecords;
  return {
    ...(used === undefined ? {} : { used }),
    ...(cap === undefined ? {} : { cap }),
    ...(used === undefined || cap === undefined
      ? {}
      : { text: `${used} of ${cap} slots` }),
  };
}

export interface AmendmentRecordView {
  readonly id: string;
  readonly amendmentId: string;
  readonly name?: string;
  readonly uptakeFactor?: number;
  readonly waterHoldingUplift?: number;
  readonly nitrogenCreditKgHa?: number;
  readonly appliedYearIndex: number;
  readonly appliedDay: number;
  readonly durationDays: number;
  readonly elapsedDays: number;
  readonly remainingDays: number;
  readonly active: boolean;
  readonly overApplicationPenaltyCents?: number;
}

export interface AmendmentCatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly costCentsPerAcre: number;
  readonly uptakeFactor: number;
  readonly waterHoldingUplift: number;
  readonly nitrogenCreditKgHa: number;
  readonly persistenceDays: number;
  /** Plain phrase ranking this product on the published numbers only. */
  readonly bestFor: string;
}

export interface AmendmentProfileView {
  readonly fieldId: string;
  readonly records: readonly AmendmentRecordView[];
  readonly slotsUsed?: number;
  readonly slotsCap?: number;
  readonly uptakeFactor?: number;
  readonly uptakeCap?: number;
  readonly waterFactor?: number;
  readonly nitrogenCreditKgHa?: number;
  readonly maxActivePerId?: number;
  readonly penaltyCentsPerAcre?: number;
  readonly profiles: readonly AmendmentCatalogEntry[];
}

function bestForPhrase(
  entry: {
    readonly uptakeFactor: number;
    readonly waterHoldingUplift: number;
    readonly nitrogenCreditKgHa: number;
    readonly persistenceDays: number;
  },
  catalog: readonly {
    readonly uptakeFactor: number;
    readonly waterHoldingUplift: number;
    readonly nitrogenCreditKgHa: number;
    readonly persistenceDays: number;
  }[],
): string {
  const max = (pick: (row: (typeof catalog)[number]) => number): number =>
    Math.max(...catalog.map(pick));
  const min = (pick: (row: (typeof catalog)[number]) => number): number =>
    Math.min(...catalog.map(pick));
  const parts: string[] = [];
  const maxUptake = max((row) => row.uptakeFactor);
  if (entry.uptakeFactor === maxUptake) {
    parts.push(`Best uptake +${Math.round((maxUptake - 1) * 100)}%`);
  }
  const maxWater = max((row) => row.waterHoldingUplift);
  if (entry.waterHoldingUplift === maxWater && maxWater > 0) {
    parts.push(`Best water holding +${Math.round(maxWater * 100)}%`);
  }
  const maxN = max((row) => row.nitrogenCreditKgHa);
  if (entry.nitrogenCreditKgHa === maxN && maxN > 0) {
    parts.push(`N credit ${maxN} kg/ha`);
  }
  if (entry.persistenceDays === min((row) => row.persistenceDays)) {
    parts.push(`Shortest commitment ${entry.persistenceDays} d`);
  } else if (entry.persistenceDays === max((row) => row.persistenceDays)) {
    parts.push(`Longest persistence ${entry.persistenceDays} d`);
  }
  return parts.length === 0 ? 'Balanced profile' : parts.join(' · ');
}

/**
 * Amendment drawer rows from the engine's `amendmentProfile` field slice.
 * Every number is copied; a field without the slice is omitted rather than
 * shown with a plausible default.
 */
export function amendmentProfileViews(
  fields: readonly unknown[],
): AmendmentProfileView[] {
  const rows: AmendmentProfileView[] = [];
  fields.forEach((raw, index) => {
    const record = asRecord(raw);
    const profile = asRecord(record['amendmentProfile']);
    if (Object.keys(profile).length === 0) return;
    const idValue = record['fieldId'] ?? record['field_id'] ?? record['id'];
    const fieldId =
      typeof idValue === 'string' && idValue.length > 0
        ? idValue
        : `field-${index + 1}`;
    const records: AmendmentRecordView[] = [];
    for (const entry of Array.isArray(profile['records'])
      ? profile['records']
      : []) {
      const row = asRecord(entry);
      const id = typeof row['id'] === 'string' ? row['id'] : undefined;
      const amendmentId =
        typeof row['amendmentId'] === 'string' ? row['amendmentId'] : undefined;
      const appliedYearIndex = finiteNumber(row['appliedYearIndex']);
      const appliedDay = finiteNumber(row['appliedDay']);
      const durationDays = finiteNumber(row['durationDays']);
      const elapsedDays = finiteNumber(row['elapsedDays']);
      const remainingDays = finiteNumber(row['remainingDays']);
      if (
        id === undefined ||
        amendmentId === undefined ||
        appliedYearIndex === undefined ||
        appliedDay === undefined ||
        durationDays === undefined ||
        elapsedDays === undefined ||
        remainingDays === undefined
      ) {
        continue;
      }
      const name = typeof row['name'] === 'string' ? row['name'] : undefined;
      const uptakeFactor = finiteNumber(row['uptakeFactor']);
      const waterHoldingUplift = finiteNumber(row['waterHoldingUplift']);
      const nitrogenCreditKgHa = finiteNumber(row['nitrogenCreditKgHa']);
      const penalty = finiteNumber(row['overApplicationPenaltyCents']);
      records.push({
        id,
        amendmentId,
        ...(name === undefined ? {} : { name }),
        ...(uptakeFactor === undefined ? {} : { uptakeFactor }),
        ...(waterHoldingUplift === undefined ? {} : { waterHoldingUplift }),
        ...(nitrogenCreditKgHa === undefined ? {} : { nitrogenCreditKgHa }),
        appliedYearIndex,
        appliedDay,
        durationDays,
        elapsedDays,
        remainingDays,
        active: row['active'] === true,
        ...(penalty === undefined
          ? {}
          : { overApplicationPenaltyCents: penalty }),
      });
    }
    const catalog = (
      Array.isArray(profile['profiles']) ? profile['profiles'] : []
    ).flatMap((entry): Omit<AmendmentCatalogEntry, 'bestFor'>[] => {
      const row = asRecord(entry);
      const id = typeof row['id'] === 'string' ? row['id'] : undefined;
      const name = typeof row['name'] === 'string' ? row['name'] : undefined;
      const costCentsPerAcre = finiteNumber(row['costCentsPerAcre']);
      const uptakeFactor = finiteNumber(row['uptakeFactor']);
      const waterHoldingUplift = finiteNumber(row['waterHoldingUplift']);
      const nitrogenCreditKgHa = finiteNumber(row['nitrogenCreditKgHa']);
      const persistenceDays = finiteNumber(row['persistenceDays']);
      if (
        id === undefined ||
        name === undefined ||
        costCentsPerAcre === undefined ||
        uptakeFactor === undefined ||
        waterHoldingUplift === undefined ||
        nitrogenCreditKgHa === undefined ||
        persistenceDays === undefined
      ) {
        return [];
      }
      return [
        {
          id,
          name,
          costCentsPerAcre,
          uptakeFactor,
          waterHoldingUplift,
          nitrogenCreditKgHa,
          persistenceDays,
        },
      ];
    });
    rows.push({
      fieldId,
      records,
      ...(finiteNumber(profile['slotsUsed']) === undefined
        ? {}
        : { slotsUsed: finiteNumber(profile['slotsUsed']) }),
      ...(finiteNumber(profile['slotsCap']) === undefined
        ? {}
        : { slotsCap: finiteNumber(profile['slotsCap']) }),
      ...(finiteNumber(profile['uptakeFactor']) === undefined
        ? {}
        : { uptakeFactor: finiteNumber(profile['uptakeFactor']) }),
      ...(finiteNumber(profile['uptakeCap']) === undefined
        ? {}
        : { uptakeCap: finiteNumber(profile['uptakeCap']) }),
      ...(finiteNumber(profile['waterFactor']) === undefined
        ? {}
        : { waterFactor: finiteNumber(profile['waterFactor']) }),
      ...(finiteNumber(profile['nitrogenCreditKgHa']) === undefined
        ? {}
        : { nitrogenCreditKgHa: finiteNumber(profile['nitrogenCreditKgHa']) }),
      ...(finiteNumber(profile['maxActivePerId']) === undefined
        ? {}
        : { maxActivePerId: finiteNumber(profile['maxActivePerId']) }),
      ...(finiteNumber(profile['penaltyCentsPerAcre']) === undefined
        ? {}
        : {
            penaltyCentsPerAcre: finiteNumber(profile['penaltyCentsPerAcre']),
          }),
      profiles: catalog.map((entry) => ({
        ...entry,
        bestFor: bestForPhrase(entry, catalog),
      })),
    });
  });
  return rows;
}

export interface VarietyView {
  readonly cropId: string;
  readonly id: string;
  readonly name: string;
  readonly maturityOffsetDays: number;
  readonly yieldPotentialPct: number;
  readonly diseaseResistancePct: number;
  readonly seedCostPremiumPct: number;
}

/**
 * Variety rows the crop catalog publishes: traits and the seed-cost premium,
 * grouped back to their crop. No rank or winner is invented here.
 */
export function varietyCatalog(crops: readonly unknown[]): VarietyView[] {
  const rows: VarietyView[] = [];
  for (const raw of crops) {
    const crop = asRecord(raw);
    const cropId =
      typeof crop['cropId'] === 'string' ? crop['cropId'] : undefined;
    if (cropId === undefined) continue;
    for (const entry of Array.isArray(crop['varieties'])
      ? crop['varieties']
      : []) {
      const variety = asRecord(entry);
      const id = typeof variety['id'] === 'string' ? variety['id'] : undefined;
      const name =
        typeof variety['name'] === 'string' ? variety['name'] : undefined;
      const maturityOffsetDays = finiteNumber(variety['maturityOffsetDays']);
      const yieldPotentialPct = finiteNumber(variety['yieldPotentialPct']);
      const diseaseResistancePct = finiteNumber(
        variety['diseaseResistancePct'],
      );
      const seedCostPremiumPct = finiteNumber(variety['seedCostPremiumPct']);
      if (
        id === undefined ||
        name === undefined ||
        maturityOffsetDays === undefined ||
        yieldPotentialPct === undefined ||
        diseaseResistancePct === undefined ||
        seedCostPremiumPct === undefined
      ) {
        continue;
      }
      rows.push({
        cropId,
        id,
        name,
        maturityOffsetDays,
        yieldPotentialPct,
        diseaseResistancePct,
        seedCostPremiumPct,
      });
    }
  }
  return rows;
}

export interface SeedLot {
  readonly productId: string;
  readonly name?: string;
  readonly quantity?: number;
  readonly unit?: string;
  readonly valueCents?: number;
  readonly expiry?: string | number;
}

function expiryValue(fields: ScalarFields): string | number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (!/expir|best.?before|shelf|until/i.test(key)) continue;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function earliestExpiry(
  left: string | number | undefined,
  right: string | number | undefined,
): string | number | undefined {
  if (left === undefined) return right;
  if (right === undefined) return left;
  if (typeof left === 'number' && typeof right === 'number') {
    return Math.min(left, right);
  }
  return String(left).localeCompare(String(right)) <= 0 ? left : right;
}

function productIdOf(
  fields: ScalarFields,
  fallback: string,
): string | undefined {
  for (const key of [
    'productId',
    'product_id',
    'itemId',
    'item_id',
    'seedId',
    'seed_id',
  ]) {
    const value = fields[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return SEED.test(fallback) ? fallback : undefined;
}

/** Seed lots from the product catalog and matching inventory/product records. */
export function seedLots(
  products: readonly unknown[],
  records: readonly EntityRecordView[],
): SeedLot[] {
  const rows = new Map<string, SeedLot>();
  const merge = (row: SeedLot): void => {
    const prev = rows.get(row.productId);
    if (prev === undefined) {
      rows.set(row.productId, row);
      return;
    }
    const quantity =
      prev.quantity === undefined
        ? row.quantity
        : row.quantity === undefined
          ? prev.quantity
          : prev.quantity + row.quantity;
    const valueCents =
      prev.valueCents === undefined
        ? row.valueCents
        : row.valueCents === undefined
          ? prev.valueCents
          : prev.valueCents + row.valueCents;
    const name = prev.name ?? row.name;
    const unit = prev.unit ?? row.unit;
    const expiry = earliestExpiry(prev.expiry, row.expiry);
    rows.set(row.productId, {
      productId: row.productId,
      ...(name === undefined ? {} : { name }),
      ...(quantity === undefined ? {} : { quantity }),
      ...(unit === undefined ? {} : { unit }),
      ...(valueCents === undefined ? {} : { valueCents }),
      ...(expiry === undefined ? {} : { expiry }),
    });
  };
  for (const raw of products) {
    const product = asRecord(raw);
    const idValue =
      product['productId'] ?? product['product_id'] ?? product['id'];
    const productId = typeof idValue === 'string' ? idValue : undefined;
    if (productId === undefined) continue;
    const name =
      typeof product['name'] === 'string' ? product['name'] : undefined;
    const category =
      typeof product['category'] === 'string' ? product['category'] : undefined;
    if (!SEED.test(`${productId} ${name ?? ''} ${category ?? ''}`)) continue;
    const fields = scalarFields(product);
    const unit =
      typeof fields['unit'] === 'string' ? fields['unit'] : undefined;
    const valueCents = numberValue(fields, (key) =>
      /value.*cents|price.*cents|cost.*cents/i.test(key),
    )?.value;
    merge({
      productId,
      ...(name === undefined ? {} : { name }),
      ...(unit === undefined ? {} : { unit }),
      ...(valueCents === undefined ? {} : { valueCents }),
    });
  }
  for (const record of records) {
    const fields = mergedFields(asRecord(record.fields), [
      'lot',
      'inventory',
      'seed',
    ]);
    const productId = productIdOf(fields, record.id);
    const name =
      typeof fields['name'] === 'string' ? fields['name'] : undefined;
    const category =
      typeof fields['category'] === 'string' ? fields['category'] : undefined;
    const hay = `${record.kind} ${record.id} ${record.label ?? ''} ${productId ?? ''} ${name ?? ''} ${category ?? ''}`;
    if (!SEED.test(hay)) continue;
    if (productId === undefined) continue;
    const quantity = numberValue(
      fields,
      (key) =>
        /^(quantity|qty|units?|on.?hand)$/i.test(key) || /quantity/i.test(key),
    )?.value;
    const unit =
      typeof fields['unit'] === 'string' ? fields['unit'] : undefined;
    const valueCents = numberValue(fields, (key) =>
      /value.*cents|cents.*value|cost.*cents|price.*cents/i.test(key),
    )?.value;
    const expiry = expiryValue(fields);
    merge({
      productId,
      ...(name === undefined ? {} : { name }),
      ...(quantity === undefined ? {} : { quantity }),
      ...(unit === undefined ? {} : { unit }),
      ...(valueCents === undefined ? {} : { valueCents }),
      ...(expiry === undefined ? {} : { expiry }),
    });
  }
  return [...rows.values()];
}

export interface LabelCheck {
  readonly id: string;
  readonly phiDays?: number;
  readonly reiHours?: number;
  readonly bufferM?: number;
  readonly resistanceMode?: string;
}

/** Spray-label checks, keeping only the rows that report at least one value. */
export function labelChecks(
  records: readonly EntityRecordView[],
): LabelCheck[] {
  const rows: LabelCheck[] = [];
  for (const record of records) {
    const fields = mergedFields(asRecord(record.fields), [
      'label',
      'applicationConstraints',
      'product',
    ]);
    const phiDays = numberValue(fields, (key) =>
      /phi|pre.?harvest/i.test(key),
    )?.value;
    const reiHours = numberValue(fields, (key) =>
      /rei|re.?entry/i.test(key),
    )?.value;
    const bufferM = numberValue(fields, (key) =>
      /buffer|setback|drift/i.test(key),
    )?.value;
    const resistanceMode = textValue(fields, (key) =>
      /resistance.*mode|mode.*resistance|mode.?of.?action|moa|chemistry|group/i.test(
        key,
      ),
    );
    if (
      phiDays === undefined &&
      reiHours === undefined &&
      bufferM === undefined &&
      resistanceMode === undefined
    ) {
      continue;
    }
    rows.push({
      id: record.id,
      ...(phiDays === undefined ? {} : { phiDays }),
      ...(reiHours === undefined ? {} : { reiHours }),
      ...(bufferM === undefined ? {} : { bufferM }),
      ...(resistanceMode === undefined ? {} : { resistanceMode }),
    });
  }
  return rows;
}

export interface FuelPrice {
  readonly productId: string;
  readonly priceCents: number;
  readonly changeCents?: number;
}

/** Diesel/fuel price rows from reported market and record prices only. */
export function fuelLadder(
  records: readonly EntityRecordView[],
  marketPrices: readonly unknown[],
): FuelPrice[] {
  const rows = new Map<string, FuelPrice>();
  const add = (
    productId: string,
    priceCents: number,
    changeCents?: number,
  ): void => {
    const prev = rows.get(productId);
    if (prev === undefined) {
      rows.set(productId, {
        productId,
        priceCents,
        ...(changeCents === undefined ? {} : { changeCents }),
      });
      return;
    }
    const change = prev.changeCents ?? changeCents;
    rows.set(productId, {
      productId,
      priceCents: prev.priceCents,
      ...(change === undefined ? {} : { changeCents: change }),
    });
  };
  for (const raw of marketPrices) {
    const price = asRecord(raw);
    const idValue = price['productId'] ?? price['product_id'] ?? price['id'];
    const productId = typeof idValue === 'string' ? idValue : undefined;
    if (productId === undefined || !FUEL.test(productId)) continue;
    const priceCents = firstNumber(
      price['priceCents'],
      price['price'],
      price['cents'],
    );
    if (priceCents === undefined) continue;
    add(
      productId,
      priceCents,
      firstNumber(price['changeCents'], price['change'], price['deltaCents']),
    );
  }
  for (const record of records) {
    const fields = mergedFields(asRecord(record.fields), ['price', 'quote']);
    const idValue = fields['productId'] ?? fields['product_id'];
    const productId =
      typeof idValue === 'string'
        ? idValue
        : FUEL.test(record.kind)
          ? record.id
          : undefined;
    if (productId === undefined || !FUEL.test(productId)) continue;
    const priceCents = numberValue(fields, (key) =>
      /price.*cents|cents.*price|spot.*cents|base.*cents|^priceCents$|^price$/i.test(
        key,
      ),
    )?.value;
    if (priceCents === undefined) continue;
    add(
      productId,
      priceCents,
      numberValue(fields, (key) =>
        /change.*cents|cents.*change|delta/i.test(key),
      )?.value,
    );
  }
  return [...rows.values()];
}
