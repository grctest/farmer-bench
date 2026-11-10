/** Loads and validates crop variety definitions used by strip trials and planting. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type VarietyCatalog, VarietyCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(VarietyCatalogSchema);

/** Loads the bundled crop-variety catalog. */
export async function loadVarietyCatalog(): Promise<VarietyCatalog> {
  const dir = fileURLToPath(new URL('./data/varieties/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'varieties.json')).json();
  return parseVarietyCatalog(catalog);
}

/** Validates raw variety data and returns its typed catalog representation. */
export function parseVarietyCatalog(value: unknown): VarietyCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid variety catalog: ${details}`);
  }
  const catalog = value as VarietyCatalog;
  const ids = new Set<string>();
  for (const [index, variety] of catalog.varieties.entries()) {
    if (ids.has(variety.id)) {
      throw new TypeError(
        `varieties.varieties[${index}].id duplicates "${variety.id}"`,
      );
    }
    ids.add(variety.id);
  }
  return catalog;
}
