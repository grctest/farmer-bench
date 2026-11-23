/** Loads and validates the negotiation catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FarmBenchValidationError } from '../core/errors.ts';
import {
  type NegotiationCatalog,
  NegotiationCatalogSchema,
} from './schemas.ts';
import { readCatalogJson, validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
/** Loads the bundled negotiation catalog. */
export async function loadNegotiationCatalog(): Promise<NegotiationCatalog> {
  const dir = fileURLToPath(new URL('./data/negotiation/', import.meta.url));
  const catalog: unknown = await readCatalogJson(join(dir, 'profiles.json'));
  return parseNegotiationCatalog(catalog);
}

/** Validates raw negotiation data and returns its typed catalog representation. */
export function parseNegotiationCatalog(value: unknown): NegotiationCatalog {
  const catalog = validateCatalogValue<NegotiationCatalog>(
    NegotiationCatalogSchema,
    value,
    'negotiation catalog',
  );
  const ids = new Set<string>();
  for (const [index, profile] of catalog.profiles.entries()) {
    if (ids.has(profile.id)) {
      throw new FarmBenchValidationError(
        `negotiation.profiles[${index}].id duplicates "${profile.id}"`,
      );
    }
    ids.add(profile.id);
  }
  return catalog;
}
