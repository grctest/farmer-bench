/** Loads and validates workforce roles, certifications, and labor-market rules. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type LabourMarketCatalog, LabourMarketSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(LabourMarketSchema);

/** Loads the bundled labour-market catalog used to configure workforce rules. */
export async function loadLabourMarketCatalog(): Promise<LabourMarketCatalog> {
  const dir = fileURLToPath(new URL('./data/labour/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'labour.json')).json();
  return parseLabourMarketCatalog(catalog);
}

/** Validates raw labour-market data and returns its typed catalog representation. */
export function parseLabourMarketCatalog(value: unknown): LabourMarketCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (validationError) =>
            `${validationError.instancePath || '/'} ${validationError.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid labour catalog: ${details}`);
  }
  const catalog = value as LabourMarketCatalog;
  assertWageBandSanity(catalog);
  return catalog;
}

/** Enforces wage-band sanity: unique skills, positive bands, and min <= max. */
function assertWageBandSanity(catalog: LabourMarketCatalog): void {
  const skills = new Set<string>();
  for (const [index, band] of catalog.wage_bands.entries()) {
    if (skills.has(band.skill)) {
      throw new TypeError(
        `labour.wage_bands[${index}].skill duplicates skill "${band.skill}"`,
      );
    }
    skills.add(band.skill);
    if (band.min_cents_per_hour <= 0) {
      throw new TypeError(
        `labour.wage_bands[${index}].min_cents_per_hour must be positive for skill "${band.skill}"`,
      );
    }
    if (band.max_cents_per_hour < band.min_cents_per_hour) {
      throw new TypeError(
        `labour.wage_bands[${index}] has max below min for skill "${band.skill}"`,
      );
    }
  }
  if (catalog.wage_bands.length === 0) {
    throw new TypeError('labour.wage_bands must list at least one skill band');
  }
  if (catalog.owner_operator.max_hours_per_day > 24) {
    throw new TypeError(
      'labour.owner_operator.max_hours_per_day must not exceed 24',
    );
  }
  if (catalog.owner_operator.overtime_multiplier < 1) {
    throw new TypeError(
      'labour.owner_operator.overtime_multiplier must be at least 1',
    );
  }
}
