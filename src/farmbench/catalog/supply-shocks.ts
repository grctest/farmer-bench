/** Loads and validates the supply-shock catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FarmBenchValidationError } from '../core/errors.ts';
import {
  type SupplyShockCatalog,
  SupplyShockCatalogSchema,
} from './schemas.ts';
import { readCatalogJson, validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Certifications and supply shocks]]
/** Loads the bundled supply-shock catalog. */
export async function loadSupplyShockCatalog(): Promise<SupplyShockCatalog> {
  const dir = fileURLToPath(new URL('./data/supply-shocks/', import.meta.url));
  const catalog: unknown = await readCatalogJson(join(dir, 'shocks.json'));
  return parseSupplyShockCatalog(catalog);
}

/** Validates raw supply-shock data and returns its typed catalog representation. */
export function parseSupplyShockCatalog(value: unknown): SupplyShockCatalog {
  const catalog = validateCatalogValue<SupplyShockCatalog>(
    SupplyShockCatalogSchema,
    value,
    'supply-shock catalog',
  );
  const ids = new Set<string>();
  for (const [index, shock] of catalog.shocks.entries()) {
    if (ids.has(shock.id)) {
      throw new FarmBenchValidationError(
        `supply-shocks.shocks[${index}].id duplicates "${shock.id}"`,
      );
    }
    if (shock.max_duration_days < shock.min_duration_days) {
      throw new FarmBenchValidationError(
        `supply-shocks.shocks[${index}] max duration precedes min duration`,
      );
    }
    ids.add(shock.id);
  }
  return catalog;
}
