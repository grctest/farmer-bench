/** Loads and validates the supply-shock catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type SupplyShockCatalog,
  SupplyShockCatalogSchema,
} from './schemas.ts';
import { sharedAjv } from './validate.ts';

const validate = sharedAjv.compile<SupplyShockCatalog>(
  SupplyShockCatalogSchema,
);

// @lat: [[catalog-loaders#Catalog loaders#Certifications and supply shocks]]
/** Loads the bundled supply-shock catalog. */
export async function loadSupplyShockCatalog(): Promise<SupplyShockCatalog> {
  const dir = fileURLToPath(new URL('./data/supply-shocks/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'shocks.json')).json();
  return parseSupplyShockCatalog(catalog);
}

/** Validates raw supply-shock data and returns its typed catalog representation. */
export function parseSupplyShockCatalog(value: unknown): SupplyShockCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid supply-shock catalog: ${details}`);
  }
  const catalog = value;
  const ids = new Set<string>();
  for (const [index, shock] of catalog.shocks.entries()) {
    if (ids.has(shock.id)) {
      throw new TypeError(
        `supply-shocks.shocks[${index}].id duplicates "${shock.id}"`,
      );
    }
    if (shock.max_duration_days < shock.min_duration_days) {
      throw new TypeError(
        `supply-shocks.shocks[${index}] max duration precedes min duration`,
      );
    }
    ids.add(shock.id);
  }
  return catalog;
}
