import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format';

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
    const values = mergedFields(record, ['soil', 'topsoil', 'phStatus']);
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
      const unique = [...new Set(parts)];
      if (unique.length > 0) lagNote = unique.join(' · ');
    }
  }
  return {
    ...(ph === undefined ? {} : { ph }),
    ...(target === undefined ? {} : { target }),
    ...(lagNote === undefined ? {} : { lagNote }),
  };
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
