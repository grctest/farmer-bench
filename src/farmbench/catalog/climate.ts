/** Loads and validates the climate catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type ClimateCatalog, ClimateCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(ClimateCatalogSchema);

/** Loads the bundled climate catalog. */
export async function loadClimateCatalog(): Promise<ClimateCatalog> {
  const dir = fileURLToPath(new URL('./data/climate/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'regimes.json')).json();
  return parseClimateCatalog(catalog);
}

/** Validates raw climate data and returns its typed catalog representation. */
export function parseClimateCatalog(value: unknown): ClimateCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid climate catalog: ${details}`);
  }
  const catalog = value as ClimateCatalog;
  const ids = new Set<string>();
  for (const [index, regime] of catalog.regimes.entries()) {
    if (ids.has(regime.id)) {
      throw new TypeError(
        `climate.regimes[${index}].id duplicates "${regime.id}"`,
      );
    }
    if (regime.max_years < regime.min_years) {
      throw new TypeError(
        `climate.regimes[${index}] max years precedes min years`,
      );
    }
    ids.add(regime.id);
  }
  return catalog;
}
