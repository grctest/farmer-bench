import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format';

// @lat: [[operator-dashboard#Web client#Game logic#Harvest loss attribution]]
const FIELD_KEY = /field|paddock|zone/i;
const HARVEST_KIND = /lot|harvest|product|output/i;
const HARVEST_FIELD =
  /harvest|yield|quantity|unit|grade|moisture|product|crop/i;
const STRESS_KIND = /pest|disease|weed|wildlife|alert/i;
const FACTOR_KEY = /pressure|severity|loss/i;
const LOSS_PCT_KEY = /loss.*(pct|percent)|(pct|percent).*loss/i;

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

function idOf(record: Record<string, unknown>, fallback: string): string {
  return textIn(record, ['id', 'alertId', 'alert_id', 'code']) ?? fallback;
}

function scalarFields(
  record: Record<string, unknown>,
): Record<string, unknown> {
  const fields: Record<string, unknown> = { ...asRecord(record['fields']) };
  for (const [key, value] of Object.entries(record)) {
    if (key === 'fields' || key === 'links') continue;
    if (key === 'kind' || key === 'id' || key === 'label' || key === 'detail') {
      continue;
    }
    if (fields[key] === undefined) fields[key] = value;
  }
  return fields;
}

function linkedToField(
  record: Record<string, unknown>,
  fieldId: string,
): boolean {
  if (record['id'] === fieldId) return true;
  if (record['fieldId'] === fieldId || record['field_id'] === fieldId) {
    return true;
  }
  const links = record['links'];
  if (Array.isArray(links) && links.includes(fieldId)) return true;
  return Object.entries(scalarFields(record)).some(
    ([key, value]) => FIELD_KEY.test(key) && value === fieldId,
  );
}

/**
 * Field, paddock or zone id carried by a record, preferring an explicit
 * field-like field key and falling back to field-shaped links.
 */
export function fieldIdOf(record: unknown): string | undefined {
  const row = asRecord(record);
  const fields = asRecord(row['fields']);
  for (const [key, value] of Object.entries(fields)) {
    if (FIELD_KEY.test(key) && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  for (const [key, value] of Object.entries(row)) {
    if (key === 'fields' || key === 'links') continue;
    if (FIELD_KEY.test(key) && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  const links = Array.isArray(row['links'])
    ? row['links'].filter(
        (link): link is string => typeof link === 'string' && link.length > 0,
      )
    : [];
  for (const link of links) {
    const prefixed = /^([^:=]+)[:=](.+)$/.exec(link);
    if (prefixed !== null && FIELD_KEY.test(prefixed[1] ?? '')) {
      return prefixed[2];
    }
    if (FIELD_KEY.test(link)) return link;
  }
  for (const link of links) {
    if (/^f[-_0-9]/i.test(link)) return link;
  }
  if (HARVEST_KIND.test(String(row['kind'] ?? ''))) return links[0];
  return undefined;
}

export interface HarvestLot {
  readonly id: string;
  readonly fieldId?: string;
  readonly productId?: string;
  readonly quantity?: number;
  readonly unit?: string;
  readonly grade?: string;
  readonly moisturePct?: number;
}

/** Harvest, product and output lots with their reported quantity and quality. */
export function harvestLots(
  records: readonly EntityRecordView[],
): HarvestLot[] {
  const lots: HarvestLot[] = [];
  for (const record of records) {
    if (!HARVEST_KIND.test(record.kind)) continue;
    const fields = asRecord(record.fields);
    const fieldId = fieldIdOf(record);
    const harvestish = Object.keys(fields).some((key) =>
      HARVEST_FIELD.test(key),
    );
    if (fieldId === undefined && !harvestish) continue;
    const productId = textIn(fields, [
      'productId',
      'product_id',
      'cropId',
      'crop_id',
      'commodityId',
      'commodity_id',
    ]);
    const quantity = numberIn(fields, [
      'quantity',
      'harvestedQuantity',
      'harvested_quantity',
      'netQuantity',
      'net_quantity',
      'qty',
    ]);
    const unit = textIn(fields, ['unit', 'quantityUnit', 'quantity_unit']);
    const grade = textIn(fields, ['grade', 'qualityGrade', 'quality_grade']);
    const moisturePct = numberIn(fields, [
      'moisturePct',
      'moisture_pct',
      'grainMoisturePct',
      'harvestMoisturePct',
    ]);
    lots.push({
      id: record.id,
      ...(fieldId === undefined ? {} : { fieldId }),
      ...(productId === undefined ? {} : { productId }),
      ...(quantity === undefined ? {} : { quantity }),
      ...(unit === undefined ? {} : { unit }),
      ...(grade === undefined ? {} : { grade }),
      ...(moisturePct === undefined ? {} : { moisturePct }),
    });
  }
  return lots;
}

export interface LossFactor {
  readonly id: string;
  readonly kind: string;
  readonly factor: string;
  readonly value?: string | number;
  readonly unit?: string;
  readonly note?: string;
}

/**
 * Pressure, severity and loss factors reported by pest, disease, weed,
 * wildlife or alert records linked to one field. Records without a factor
 * field contribute nothing.
 */
export function lossFactors(
  records: readonly unknown[],
  fieldId: string,
): LossFactor[] {
  const id = fieldId.trim();
  if (id === '') return [];
  const factors: LossFactor[] = [];
  const seen = new Set<string>();
  records.forEach((raw, index) => {
    const row = asRecord(raw);
    const kind =
      typeof row['kind'] === 'string' && row['kind'].length > 0
        ? row['kind']
        : 'alert';
    if (!STRESS_KIND.test(kind)) return;
    if (!linkedToField(row, id)) return;
    const recordId = idOf(row, `${kind}-${index + 1}`);
    const fields = scalarFields(row);
    const note = textIn(row, ['note', 'detail', 'message', 'label']);
    for (const [key, value] of Object.entries(fields)) {
      if (!FACTOR_KEY.test(key)) continue;
      if (typeof value !== 'number' && typeof value !== 'string') continue;
      if (typeof value === 'string' && value.length === 0) continue;
      const key2 = `${recordId}:${key}`;
      if (seen.has(key2)) continue;
      seen.add(key2);
      const unit = textIn(fields, [`${key}Unit`, `${key}_unit`, 'unit']);
      factors.push({
        id: recordId,
        kind,
        factor: key,
        value,
        ...(unit === undefined ? {} : { unit }),
        ...(note === undefined ? {} : { note }),
      });
    }
  });
  return factors;
}

export interface FieldAttribution {
  readonly fieldId: string;
  readonly lotIds: readonly string[];
  readonly factors: readonly LossFactor[];
  readonly reportedLossPct?: number;
  readonly sources: readonly string[];
}

export interface LossAttributionInput {
  readonly lots: readonly HarvestLot[];
  readonly records?: readonly EntityRecordView[];
  readonly alerts?: readonly unknown[];
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Groups harvest lots and linked loss factors per field. A reported loss is
 * only the sum of loss percentages actually present on linked records, never
 * a share derived from pressure.
 */
export function attributeLosses(
  input: LossAttributionInput,
): FieldAttribution[] {
  const lots = input.lots;
  const sources: readonly unknown[] = [
    ...(input.records ?? []),
    ...(input.alerts ?? []),
  ];
  const fieldIds: string[] = [];
  const ensure = (fieldId: string | undefined): void => {
    if (
      fieldId !== undefined &&
      fieldId !== '' &&
      !fieldIds.includes(fieldId)
    ) {
      fieldIds.push(fieldId);
    }
  };
  for (const lot of lots) ensure(lot.fieldId);
  for (const raw of sources) ensure(fieldIdOf(raw));

  return fieldIds.map((fieldId) => {
    const lotIds = lots
      .filter((lot) => lot.fieldId === fieldId)
      .map((lot) => lot.id);
    const factors = lossFactors(sources, fieldId);
    const sourceIds: string[] = [...lotIds];
    let lossTotal: number | undefined;
    for (const raw of sources) {
      const row = asRecord(raw);
      if (!linkedToField(row, fieldId)) continue;
      const fields = scalarFields(row);
      let hasLoss = false;
      for (const [key, value] of Object.entries(fields)) {
        if (!LOSS_PCT_KEY.test(key)) continue;
        if (typeof value !== 'number' || !Number.isFinite(value)) continue;
        lossTotal = (lossTotal ?? 0) + value;
        hasLoss = true;
      }
      if (hasLoss) sourceIds.push(idOf(row, String(row['kind'] ?? 'record')));
    }
    for (const factor of factors) sourceIds.push(factor.id);
    return {
      fieldId,
      lotIds,
      factors,
      ...(lossTotal === undefined ? {} : { reportedLossPct: round(lossTotal) }),
      sources: [...new Set(sourceIds)],
    };
  });
}

/** One readable line per attributed field: lots, factor names and loss. */
export function attributionSummary(
  rows: readonly FieldAttribution[],
): string[] {
  return rows.map((row) => {
    const lotText =
      row.lotIds.length === 0
        ? 'no lots'
        : `${row.lotIds.length} lot${row.lotIds.length === 1 ? '' : 's'}`;
    const names = [...new Set(row.factors.map((factor) => factor.factor))];
    const factorText =
      names.length === 0 ? 'no factors' : `factors ${names.join(', ')}`;
    const lossText =
      row.reportedLossPct === undefined
        ? ''
        : `, reported loss ~${row.reportedLossPct}% (estimate)`;
    return `${row.fieldId}: ${lotText}; ${factorText}${lossText}`;
  });
}
