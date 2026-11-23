/** Loads and validates the human-baseline catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FarmBenchValidationError } from '../core/errors.ts';
import {
  type HumanBaselineCatalog,
  HumanBaselineCatalogSchema,
} from './schemas.ts';
import { readCatalogJson, validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Certifications and supply shocks]]
/** Loads the bundled human-baseline catalog. */
export async function loadHumanBaselineCatalog(): Promise<HumanBaselineCatalog> {
  const dir = fileURLToPath(
    new URL('./data/human-baselines/', import.meta.url),
  );
  const catalog: unknown = await readCatalogJson(join(dir, 'cohorts.json'));
  return parseHumanBaselineCatalog(catalog);
}

/** Validates raw human-baseline data and returns its typed catalog representation. */
export function parseHumanBaselineCatalog(
  value: unknown,
): HumanBaselineCatalog {
  const catalog = validateCatalogValue<HumanBaselineCatalog>(
    HumanBaselineCatalogSchema,
    value,
    'human-baseline catalog',
  );
  const ids = new Set<string>();
  for (const [index, cohort] of catalog.cohorts.entries()) {
    if (ids.has(cohort.id)) {
      throw new FarmBenchValidationError(
        `human-baselines.cohorts[${index}].id duplicates "${cohort.id}"`,
      );
    }
    ids.add(cohort.id);
  }
  return catalog;
}
