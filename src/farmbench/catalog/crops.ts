/** Loads crop definitions and validates their planting and harvest windows. */
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { runDayFromCalendarDate } from '../core/calendar.ts';
import { type CropCatalog, CropCatalogSchema } from './schemas.ts';

const validateCropCatalogSchema = new Ajv({ allErrors: true }).compile(
  CropCatalogSchema,
);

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

/** Validates the explicit crop catalog and rejects duplicate IDs or invalid dates. */
export function parseCropCatalog(value: unknown): CropCatalog {
  if (!validateCropCatalogSchema(value)) {
    const details =
      validateCropCatalogSchema.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid crop catalog: ${details}`);
  }

  const catalog = value as CropCatalog;
  const ids = new Set<string>();
  for (const crop of catalog.crops) {
    if (ids.has(crop.id)) {
      throw new TypeError(`Duplicate crop ID: ${crop.id}`);
    }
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
  }
  return catalog;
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
];

/** Finds a crop definition by id. */
export function findCropDefinition(
  catalog: CropCatalog,
  cropId: string,
): CropCatalog['crops'][number] | undefined {
  return catalog.crops.find((crop) => crop.id === cropId);
}

/** True when the crop needs specialty quality/cost bands instead of grain rules. */
export function isSpecialtyCrop(cropId: string): boolean {
  return SPECIALTY_CROP_IDS.includes(cropId);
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
    runDayFromCalendarDate(window.end.month, window.end.day) + yearOffset * 365;
  return { startDay, endDay };
}

/** True when a run day sits inside the crop's planting window. */
export function withinPlantingWindow(
  crop: CropCatalog['crops'][number],
  day: number,
): boolean {
  if (!Number.isInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be an integer within 1-365');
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
