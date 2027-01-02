/** Loads crop definitions and validates their planting and harvest windows. */
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DAYS_PER_CROP_YEAR,
  runDayFromCalendarDate,
} from '../core/calendar.ts';
import {
  type CropCatalog,
  CropCatalogSchema,
  FLOWER_CROP_IDS,
  isCatalogCropId,
} from './schemas.ts';
import { assertSeedPopulations } from './seed-populations.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
/** Loads one file per crop, checks filename-to-ID agreement, and validates the catalog. */
export async function loadCropCatalog(): Promise<CropCatalog> {
  const directory = fileURLToPath(new URL('./data/crops/', import.meta.url));
  const files: string[] = [];
  for await (const file of new Bun.Glob('*.json').scan({
    cwd: directory,
    onlyFiles: true,
  })) {
    files.push(file);
  }
  files.sort();

  const crops: unknown[] = [];
  for (const file of files) {
    const crop: unknown = await Bun.file(join(directory, file)).json();
    const expectedId = basename(file, '.json');
    if (
      typeof crop !== 'object' ||
      crop === null ||
      !('id' in crop) ||
      crop.id !== expectedId
    ) {
      throw new TypeError(
        `Crop file ${file} must contain the matching ID "${expectedId}"`,
      );
    }
    crops.push(crop);
  }
  return parseCropCatalog({ schema_version: 1, crops });
}

const CANONICAL_GDD_KEYS: ReadonlySet<string> = new Set([
  'base_c',
  'upper_c',
  'to_maturity_c_days',
  'basis',
  'vernalization_included',
]);

/**
 * Rejects GDD catalog rows whose unit convention is ambiguous before the
 * schema runs. Engine-internal GDD is canonical Celsius degree-days; agent
 * input in Fahrenheit degree-days must be converted by scaling with 1.8 and
 * never by adding or subtracting 32 (Plan 29 §0/A.1).
 */
export function assertCanonicalGddUnits(value: unknown): void {
  if (typeof value !== 'object' || value === null || !('crops' in value)) {
    return;
  }
  const crops = (value as { readonly crops?: unknown }).crops;
  if (!Array.isArray(crops)) return;
  for (const [index, candidate] of crops.entries()) {
    if (typeof candidate !== 'object' || candidate === null) continue;
    const row = candidate as Record<string, unknown>;
    const gdd = row['gdd'];
    if (typeof gdd !== 'object' || gdd === null) continue;
    const gddRow = gdd as Record<string, unknown>;
    const ambiguousKeys = Object.keys(gddRow).filter((key) => {
      if (CANONICAL_GDD_KEYS.has(key)) return false;
      return (
        key.includes('f_days') ||
        key.endsWith('_f') ||
        (key.endsWith('_days') && !key.endsWith('_c_days')) ||
        ['base', 'upper', 'to_maturity', 'maturity', 'gdd'].includes(key)
      );
    });
    if (ambiguousKeys.length > 0) {
      const label = typeof row['id'] === 'string' ? row['id'] : `row ${index}`;
      throw new TypeError(
        `Ambiguous GDD units in crop catalog ${label}: ${ambiguousKeys.join(', ')}. ` +
          'Use canonical Celsius degree-days (base_c, upper_c, to_maturity_c_days); ' +
          'convert Fahrenheit degree-days by scaling with 1.8, never adding or subtracting 32.',
      );
    }
  }
}

/** Validates the explicit crop catalog and rejects duplicate IDs or invalid dates. */
export function parseCropCatalog(value: unknown): CropCatalog {
  assertCanonicalGddUnits(value);
  const catalog = validateCatalogValue<CropCatalog>(
    CropCatalogSchema,
    value,
    'crop catalog',
  );
  const ids = new Set<string>();
  for (const crop of catalog.crops) {
    if (ids.has(crop.id)) {
      throw new TypeError(`Duplicate crop ID: ${crop.id}`);
    }
    // Seed-population acceptance is a load-time invariant so a rate that can
    // no longer establish a stand is rejected before any work order prices it.
    assertSeedPopulations([crop]);
    ids.add(crop.id);
    if (crop.gdd.upper_c <= crop.gdd.base_c) {
      throw new RangeError(
        `Invalid GDD temperature bounds for ${crop.id}: upper temperature must exceed base temperature`,
      );
    }
    validateDateWindow(crop.id, 'planting', crop.planting.window);
    if (crop.planting.optimal_window !== null) {
      validateDateWindow(
        crop.id,
        'optimal planting',
        crop.planting.optimal_window,
      );
    }
    if (crop.harvest.kind === 'date_range') {
      validateDateWindow(
        crop.id,
        'harvest',
        crop.harvest.window,
        crop.harvest.year_offset,
      );
    }
    assertFlowerCropContract(crop);
    if (
      crop.flags.includes('storage_sensitive') !==
      STORAGE_SENSITIVE_CROP_IDS.includes(crop.id)
    ) {
      throw new TypeError(
        `crop ${crop.id} storage_sensitive flag must mirror STORAGE_SENSITIVE_CROP_IDS`,
      );
    }
  }
  return catalog;
}

/**
 * Enforces the annual repeat-cut flower contract at catalog load time. Purpose:
 * a flower crop cannot silently fall back to grain units, perennial stands, or
 * a missing cut plan. Owner: catalog/crops.ts. Sync: must match the contracts
 * in engine/flower-contract.ts and the crop JSON profiles.
 */
function assertFlowerCropContract(crop: CropCatalog['crops'][number]): void {
  const isFlower = (FLOWER_CROP_IDS as readonly string[]).includes(crop.id);
  const markedFlower = crop.category === 'flowers';
  if (isFlower !== markedFlower) {
    throw new TypeError(
      `crop ${crop.id} category flowers must match the canonical flower registry`,
    );
  }
  if (!isFlower) return;
  if (crop.stand_life_years !== 1) {
    throw new TypeError(`flower crop ${crop.id} must have stand_life_years 1`);
  }
  if (crop.gdd.basis !== 'per_cut' || crop.cutting === undefined) {
    throw new TypeError(
      `flower crop ${crop.id} needs per_cut GDD and a cutting plan`,
    );
  }
  if (crop.cutting.maturity_stage !== 'flowering') {
    throw new TypeError(`flower crop ${crop.id} cuts at flowering stage`);
  }
  if (crop.cutting.windows.length !== crop.cutting.expected_cuts_per_year) {
    throw new TypeError(
      `flower crop ${crop.id} needs one cut window per expected cut`,
    );
  }
  if (
    crop.yield_ceiling?.unit !== 'bunch/ac' ||
    crop.base_price?.unit !== 'bunch'
  ) {
    throw new TypeError(`flower crop ${crop.id} must use bunch units`);
  }
  if (!crop.flags.includes('ornamental')) {
    throw new TypeError(`flower crop ${crop.id} needs the ornamental flag`);
  }
  for (const window of crop.cutting.windows) {
    validateDateWindow(crop.id, 'cutting', window);
  }
}

/** Converts a crop's calendar range to run days to reject impossible dates. */
function validateDateWindow(
  cropId: string,
  label: string,
  window: CropCatalog['crops'][number]['planting']['window'],
  yearOffset = 0,
): void {
  try {
    const start = runDayFromCalendarDate(window.start.month, window.start.day);
    const end =
      runDayFromCalendarDate(window.end.month, window.end.day) +
      yearOffset * 365;
    if (end < start) {
      throw new RangeError(
        `${label} window ends before it starts for ${cropId}`,
      );
    }
  } catch (error) {
    if (error instanceof RangeError) {
      throw new RangeError(
        `Invalid ${label} window for ${cropId}: ${error.message}`,
      );
    }
    throw error;
  }
}

/** Crops with root/specialty quality and storage mechanics beyond grain. */
export const SPECIALTY_CROP_IDS: readonly string[] = [
  'potato',
  'sugar_beet',
  'alfalfa',
  'dry_bean',
  'sunflower',
  'pumpkin',
  'canola',
  'barley',
  ...FLOWER_CROP_IDS,
];

/**
 * Finds a crop definition by id. The canonical-id guard runs first so a
 * non-catalog id (for example a perennial block id such as `apple`) can never
 * match an annual-crop row, even if one were forged into the catalog.
 */
export function findCropDefinition(
  catalog: CropCatalog,
  cropId: string,
): CropCatalog['crops'][number] | undefined {
  if (!isCatalogCropId(cropId)) return undefined;
  return catalog.crops.find((crop) => crop.id === cropId);
}

/** True when the crop needs specialty quality/cost bands instead of grain rules. */
export function isSpecialtyCrop(cropId: string): boolean {
  return SPECIALTY_CROP_IDS.includes(cropId);
}

/**
 * Ids mirroring the catalog `storage_sensitive` identity flag, for engine
 * Night passes that have no catalog context. Purpose: lets storage spoilage
 * and grade aging price every flagged crop without a tool dependency.
 * Owner: catalog identity; Sync: `parseCropCatalog` rejects any catalog row
 * whose flag disagrees with this set, so the mirror cannot drift.
 */
export const STORAGE_SENSITIVE_CROP_IDS: readonly string[] = [
  'barley',
  'canola',
  'corn',
  'corn_early',
  'dry_bean',
  'oats',
  'sorghum',
  'soybean',
  'sunflower',
  'winter_wheat',
];

/** True when a crop carries the catalog `storage_sensitive` identity flag. */
export function isStorageSensitiveCrop(cropId: string): boolean {
  return STORAGE_SENSITIVE_CROP_IDS.includes(cropId);
}

/** Calendar window converted to inclusive crop-year run days. */
export function cropCalendarWindow(
  window: CropCatalog['crops'][number]['planting']['window'],
  yearOffset = 0,
): { readonly startDay: number; readonly endDay: number } {
  if (!Number.isInteger(yearOffset)) {
    throw new RangeError('year offset must be an integer');
  }
  const startDay = runDayFromCalendarDate(window.start.month, window.start.day);
  const endDay =
    runDayFromCalendarDate(window.end.month, window.end.day) +
    yearOffset * DAYS_PER_CROP_YEAR;
  return { startDay, endDay };
}

/**
 * Absolute run-day harvest window lifted by the catalog `year_offset` and the
 * stand's `plantingYear`. Purpose: both bounds sit on the same absolute scale
 * as `clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day`, so a published
 * harvest window (crop guide, field status, field observation) can be compared
 * directly to the clock instead of showing a bare day-of-year that is already
 * past. Owner: catalog crops; Sync: matches `cropCalendarWindow`.
 */
export function cropHarvestRunDayWindow(
  window: CropCatalog['crops'][number]['planting']['window'],
  yearOffset = 0,
  plantingYear = 0,
): { readonly startDay: number; readonly endDay: number } {
  if (!Number.isInteger(yearOffset) || !Number.isInteger(plantingYear)) {
    throw new RangeError('year offset and planting year must be integers');
  }
  const offset = (yearOffset + plantingYear) * DAYS_PER_CROP_YEAR;
  return {
    startDay:
      runDayFromCalendarDate(window.start.month, window.start.day) + offset,
    endDay: runDayFromCalendarDate(window.end.month, window.end.day) + offset,
  };
}

/** True when a run day sits inside the crop's planting window. */
export function withinPlantingWindow(
  crop: CropCatalog['crops'][number],
  day: number,
): boolean {
  if (!Number.isInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(
      `day must be an integer within 1-${String(DAYS_PER_CROP_YEAR)}`,
    );
  }
  const window = cropCalendarWindow(crop.planting.window);
  return day >= window.startDay && day <= window.endDay;
}

/**
 * Yield band from the crop's catalog ceiling and a relative dispersion. Used
 * for specialty cost/yield planning before the season reveals actual yield.
 */
export function cropYieldBand(
  crop: CropCatalog['crops'][number],
  relativeSpreadPct = 0.15,
): { readonly p10: number; readonly p50: number; readonly p90: number } | null {
  if (crop.yield_ceiling === null) return null;
  if (!Number.isFinite(relativeSpreadPct) || relativeSpreadPct < 0) {
    throw new RangeError('spread must be finite and non-negative');
  }
  const central = crop.yield_ceiling.quantity;
  const spread = Math.min(1, relativeSpreadPct);
  return {
    p10: Math.round(central * (1 - spread) * 1000) / 1000,
    p50: central,
    p90: Math.round(central * (1 + spread) * 1000) / 1000,
  };
}
