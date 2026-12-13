import type { EntityRecordView } from '@/api/types.ts';
import { titleCase } from '@/lib/format';
import { asRecord } from './format';

export type CropTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface StressChip {
  readonly label: string;
  readonly value: string;
  readonly tone: CropTone;
}

function textIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function numberIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function waterBand(record: Record<string, unknown>): {
  readonly low?: number;
  readonly high?: number;
} {
  for (const key of ['soilWaterBand', 'soilWaterBandMm', 'waterBand']) {
    const band = asRecord(record[key]);
    const low = numberIn(band, ['low', 'min', 'lowMm']);
    const high = numberIn(band, ['high', 'max', 'highMm']);
    if (low !== undefined || high !== undefined) return { low, high };
  }
  const low = numberIn(record, [
    'wiltingPointMm',
    'soilWaterLowMm',
    'waterLowMm',
    'waterLow',
  ]);
  const high = numberIn(record, [
    'fieldCapacityMm',
    'soilWaterHighMm',
    'waterHighMm',
    'waterHigh',
  ]);
  return { low, high };
}

/** The field card stays compact: at most this many chips are rendered. */
const MAX_STRESS_CHIPS = 7;

/**
 * Field-card stress chips, acute weather and stand loss first, then the
 * agronomic readings. Bounded so a busy field never overflows the card.
 */
export function fieldStress(field: unknown): StressChip[] {
  const record = asRecord(field);
  const stand = asRecord(record['crop']);
  const chips: StressChip[] = [];

  const rainMmLast24h = numberIn(record, ['rainMmLast24h']);
  const rainMmLast48h = numberIn(record, ['rainMmLast48h']);
  if (rainMmLast24h !== undefined && rainMmLast24h > 0) {
    const rain24 = `${round(rainMmLast24h)} mm 24h`;
    chips.push({
      label: 'Rain',
      value:
        rainMmLast48h === undefined
          ? rain24
          : `${rain24} · ${round(rainMmLast48h)} mm 48h`,
      tone: 'info',
    });
  }

  const crustLossPct = numberIn(record, ['crustLossPct']);
  if (crustLossPct !== undefined && crustLossPct > 0) {
    chips.push({
      label: 'Crust loss',
      value: `${round(crustLossPct)}% stand`,
      tone: crustLossPct > 20 ? 'danger' : 'warning',
    });
  }

  if (record['trafficable'] === false) {
    const reason = textIn(record, ['trafficabilityReason'])?.trim();
    chips.push({
      label: 'Field access',
      value:
        reason === undefined || reason.length === 0
          ? 'blocked until dry'
          : reason,
      tone: 'danger',
    });
  }

  const gddFraction =
    numberIn(record, ['gddFraction']) ?? numberIn(stand, ['gddFraction']);
  if (gddFraction !== undefined) {
    chips.push({
      label: 'Season GDD',
      value: `${Math.round(gddFraction * 100)}%`,
      tone: 'info',
    });
  }

  const soilTemperatureC = numberIn(record, [
    'soilTemperatureC',
    'soil_temperature_c',
  ]);
  if (soilTemperatureC !== undefined) {
    chips.push({
      label: 'Soil temp',
      value: `${round(soilTemperatureC)} °C`,
      tone: soilTemperatureC < 10 ? 'warning' : 'info',
    });
  }

  const soilWaterMm = numberIn(record, ['soilWaterMm']);
  if (soilWaterMm !== undefined) {
    const band = waterBand(record);
    const status =
      band.low !== undefined && soilWaterMm < band.low
        ? 'low'
        : band.high !== undefined && soilWaterMm > band.high
          ? 'high'
          : undefined;
    chips.push({
      label: 'Soil water',
      value: `${round(soilWaterMm)} mm${status === undefined ? '' : ` · ${status}`}`,
      tone: status === undefined ? 'info' : 'warning',
    });
  }

  const compaction = numberIn(record, ['compaction']);
  if (compaction !== undefined) {
    chips.push({
      label: 'Compaction',
      value:
        compaction <= 1
          ? `${Math.round(compaction * 100)}%`
          : String(round(compaction)),
      tone: compaction >= 0.5 ? 'warning' : 'info',
    });
  }

  const tillageSystem = textIn(record, ['tillageSystem', 'tillage_system']);
  if (tillageSystem !== undefined) {
    chips.push({ label: 'Tillage', value: tillageSystem, tone: 'muted' });
  }

  const stage =
    textIn(record, ['stage', 'growthStage', 'status']) ??
    textIn(stand, ['stage', 'growthStage']);
  if (stage !== undefined) {
    chips.push({ label: 'Stage', value: stage, tone: 'info' });
  }

  return chips.slice(0, MAX_STRESS_CHIPS);
}

export interface RotationHint {
  readonly after: string;
  readonly note?: string;
}

const PREVIOUS_KEYS = [
  'previousCropId',
  'previousCrop',
  'lastCropId',
  'lastCrop',
  'priorCropId',
  'priorCrop',
] as const;

const LEGUMES = new Set(['soybean', 'alfalfa', 'drybean', 'covermix']);

function cropIdOf(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) return value;
  const record = asRecord(value);
  return textIn(record, ['cropId', 'crop_id', 'id', 'name']);
}

function previousCrop(record: Record<string, unknown>): string | undefined {
  for (const key of PREVIOUS_KEYS) {
    const crop = cropIdOf(record[key]);
    if (crop !== undefined) return crop;
  }
  return undefined;
}

function currentCrop(record: Record<string, unknown>): string | undefined {
  return (
    textIn(record, ['cropId', 'crop_id', 'crop']) ?? cropIdOf(record['crop'])
  );
}

function normalizeCrop(cropId: string): string {
  return cropId.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function rotationHint(
  field: unknown,
  records: readonly EntityRecordView[],
): RotationHint | undefined {
  const record = asRecord(field);
  const fieldId = textIn(record, ['fieldId', 'field_id', 'id']);
  let previous = previousCrop(record);
  if (previous === undefined && fieldId !== undefined) {
    for (const entry of records) {
      const fields = asRecord(entry.fields);
      const linked =
        entry.id === fieldId ||
        entry.links?.includes(fieldId) === true ||
        fields['fieldId'] === fieldId ||
        fields['field_id'] === fieldId;
      if (!linked) continue;
      previous = previousCrop(fields);
      if (previous !== undefined) break;
    }
  }
  if (previous === undefined) return undefined;

  const current = currentCrop(record);
  const normalized = normalizeCrop(previous);
  const note =
    current !== undefined && normalizeCrop(current) === normalized
      ? 'continuous-crop penalty risk'
      : LEGUMES.has(normalized)
        ? 'legume N credit possible'
        : undefined;
  return { after: previous, ...(note === undefined ? {} : { note }) };
}

export interface CropGuide {
  readonly name: string;
  readonly category?: string;
  readonly daysToMaturity?: number;
  readonly seedRate?: string;
  readonly standLifeYears?: number;
}

export function cropGuide(crop: unknown): CropGuide {
  const record = asRecord(crop);
  const cropId = textIn(record, ['cropId', 'crop_id', 'id']);
  const name =
    textIn(record, ['name']) ??
    (cropId === undefined ? 'Crop' : titleCase(cropId));
  const category = textIn(record, ['category']);
  const daysToMaturity = numberIn(record, [
    'daysToMaturity',
    'days_to_maturity',
  ]);
  const quantity = numberIn(record, ['seedRateQuantity', 'seed_rate_quantity']);
  const unit = textIn(record, ['seedRateUnit', 'seed_rate_unit']);
  const standLifeYears = numberIn(record, [
    'standLifeYears',
    'stand_life_years',
  ]);
  return {
    name,
    ...(category === undefined ? {} : { category }),
    ...(daysToMaturity === undefined ? {} : { daysToMaturity }),
    ...(quantity === undefined
      ? {}
      : {
          seedRate: unit === undefined ? `${quantity}` : `${quantity} ${unit}`,
        }),
    ...(standLifeYears === undefined ? {} : { standLifeYears }),
  };
}

export interface HarvestReadiness {
  readonly ready: boolean;
  readonly reasons: readonly string[];
}

export function harvestReadiness(
  field: unknown,
  crop?: unknown,
): HarvestReadiness {
  const record = asRecord(field);
  const stand = asRecord(record['crop']);
  const guide = crop === undefined ? undefined : cropGuide(crop);
  const subject = guide?.name ?? 'Crop';
  const stage =
    textIn(record, ['stage', 'growthStage', 'status']) ??
    textIn(stand, ['stage', 'growthStage']);
  const gddFraction =
    numberIn(record, ['gddFraction']) ?? numberIn(stand, ['gddFraction']);
  const moisturePct =
    numberIn(record, [
      'moisturePct',
      'grainMoisturePct',
      'harvestMoisturePct',
      'moisture',
    ]) ??
    numberIn(stand, [
      'moisturePct',
      'grainMoisturePct',
      'harvestMoisturePct',
      'moisture',
    ]);

  const reasons: string[] = [];
  let ready = false;
  if (stage !== undefined && /mature|ready|harvest/i.test(stage)) {
    ready = true;
    reasons.push(`${subject} stage ${stage} is harvest-ready.`);
  } else if (stage !== undefined) {
    reasons.push(`${subject} stage ${stage} is not mature yet.`);
  }

  if (gddFraction !== undefined) {
    const pct = Math.round(gddFraction * 100);
    if (gddFraction >= 1) {
      ready = true;
      reasons.push(`GDD target reached (${pct}%).`);
    } else {
      reasons.push(`GDD at ${pct}% of target.`);
    }
  }

  if (moisturePct !== undefined) {
    reasons.push(
      moisturePct > 15
        ? `Moisture ${round(moisturePct)}% is above 15%; dry before storage or expect a drying charge.`
        : `Moisture ${round(moisturePct)}% is inside the 15% harvest window.`,
    );
  }

  if (stage === undefined && gddFraction === undefined) {
    reasons.push('No stage or GDD reported for this field.');
  }

  return { ready, reasons };
}

const MAX_LOSS_LINES = 8;

function mentionsId(record: Record<string, unknown>, id: string): boolean {
  if (record['fieldId'] === id || record['field_id'] === id) return true;
  const affected = record['affectedIds'];
  if (Array.isArray(affected) && affected.includes(id)) return true;
  const data = asRecord(record['data']);
  return Object.values(data).some(
    (value) => value === id || (Array.isArray(value) && value.includes(id)),
  );
}

export function lossExplanations(
  alerts: readonly unknown[],
  fieldId: string,
): string[] {
  const id = fieldId.trim();
  if (id === '') return [];
  const needle = id.toLowerCase();
  const lines: string[] = [];
  for (const raw of alerts) {
    if (lines.length >= MAX_LOSS_LINES) break;
    const alert = asRecord(raw);
    const texts = ['message', 'title', 'summary', 'text', 'label']
      .map((key) => alert[key])
      .filter(
        (value): value is string =>
          typeof value === 'string' && value.length > 0,
      );
    const mentioned =
      texts.some((text) => text.toLowerCase().includes(needle)) ||
      mentionsId(alert, id);
    if (!mentioned) continue;
    lines.push(texts[0] ?? id);
  }
  return lines;
}

export interface BinRow {
  readonly lotId: string;
  readonly productId: string;
  readonly structureId?: string;
  readonly moisturePct?: number;
  readonly holdingWindowExceeded?: boolean;
  readonly siloHeatingRisk?: boolean;
}

export function binStrip(storageLots: readonly unknown[]): BinRow[] {
  const rows: BinRow[] = [];
  for (const raw of storageLots) {
    const lot = asRecord(raw);
    const lotId = textIn(lot, ['lotId', 'lot_id', 'id']);
    if (lotId === undefined) continue;
    const productId = textIn(lot, ['productId', 'product_id']) ?? 'unknown';
    const structureId = textIn(lot, [
      'storageStructureId',
      'structureId',
      'storage_structure_id',
    ]);
    const moisturePct = numberIn(lot, ['moisturePct', 'moisture_pct']);
    rows.push({
      lotId,
      productId,
      ...(structureId === undefined ? {} : { structureId }),
      ...(moisturePct === undefined ? {} : { moisturePct }),
      ...(lot['holdingWindowExceeded'] === true
        ? { holdingWindowExceeded: true }
        : {}),
      ...(lot['siloHeatingRisk'] === true ? { siloHeatingRisk: true } : {}),
    });
  }
  return rows;
}

export interface FieldRotationRow {
  readonly cropId: string;
  readonly accepted: boolean;
  readonly rejected: boolean;
  readonly penaltyFactor?: number;
  readonly requiredIntervalYears?: number;
  readonly consecutiveYears?: number;
  readonly reasons: readonly string[];
  readonly advice?: string;
}

export interface FieldHistoryRow {
  readonly fieldId: string;
  readonly seasons: readonly string[];
  readonly distinctCrops: number;
  readonly diversityIndex?: number;
  readonly rotation?: FieldRotationRow;
}

/** Reads the bounded crop-history desk projection for one field. */
export function fieldHistoryRow(
  fieldHistory: readonly unknown[] | undefined,
  fieldId: string,
): FieldHistoryRow | undefined {
  for (const raw of fieldHistory ?? []) {
    const record = asRecord(raw);
    if (record['fieldId'] !== fieldId) continue;
    const seasons = (Array.isArray(record['seasons']) ? record['seasons'] : [])
      .map((season) =>
        typeof season === 'string'
          ? season
          : typeof asRecord(season)['cropId'] === 'string'
            ? (asRecord(season)['cropId'] as string)
            : undefined,
      )
      .filter((cropId): cropId is string => cropId !== undefined);
    const distinctCrops =
      typeof record['distinctCrops'] === 'number'
        ? record['distinctCrops']
        : new Set(seasons).size;
    const rawRotation = asRecord(record['rotation']);
    const rotation =
      typeof rawRotation['cropId'] !== 'string'
        ? undefined
        : {
            cropId: rawRotation['cropId'] as string,
            accepted: rawRotation['accepted'] === true,
            rejected: rawRotation['rejected'] === true,
            ...(typeof rawRotation['penaltyFactor'] === 'number'
              ? { penaltyFactor: rawRotation['penaltyFactor'] }
              : {}),
            ...(typeof rawRotation['requiredIntervalYears'] === 'number'
              ? { requiredIntervalYears: rawRotation['requiredIntervalYears'] }
              : {}),
            ...(typeof rawRotation['consecutiveYears'] === 'number'
              ? { consecutiveYears: rawRotation['consecutiveYears'] }
              : {}),
            reasons: (Array.isArray(rawRotation['reasons'])
              ? rawRotation['reasons']
              : []
            ).filter((reason): reason is string => typeof reason === 'string'),
            ...(typeof rawRotation['advice'] === 'string'
              ? { advice: rawRotation['advice'] }
              : {}),
          };
    return {
      fieldId,
      seasons,
      distinctCrops,
      ...(typeof record['diversityIndex'] === 'number'
        ? { diversityIndex: record['diversityIndex'] }
        : {}),
      ...(rotation === undefined ? {} : { rotation }),
    };
  }
  return undefined;
}
