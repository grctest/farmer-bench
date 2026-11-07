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
