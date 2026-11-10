/** Loads and validates water-right, well-capacity and irrigation-energy sources. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type WaterCatalog, WaterCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(WaterCatalogSchema);

/** Loads the bundled water-source catalog. */
export async function loadWaterCatalog(): Promise<WaterCatalog> {
  const dir = fileURLToPath(new URL('./data/water/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'water.json')).json();
  return parseWaterCatalog(catalog);
}

/** Validates raw water data and returns its typed catalog representation. */
export function parseWaterCatalog(value: unknown): WaterCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid water catalog: ${details}`);
  }
  const catalog = value as WaterCatalog;
  const ids = new Set<string>();
  for (const [index, source] of catalog.sources.entries()) {
    if (ids.has(source.id)) {
      throw new TypeError(
        `water.sources[${index}].id duplicates "${source.id}"`,
      );
    }
    ids.add(source.id);
  }
  return catalog;
}
