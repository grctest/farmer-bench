/** Loads and validates the negotiation catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type NegotiationCatalog,
  NegotiationCatalogSchema,
} from './schemas.ts';
import { sharedAjv } from './validate.ts';

const validate = sharedAjv.compile<NegotiationCatalog>(
  NegotiationCatalogSchema,
);

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
/** Loads the bundled negotiation catalog. */
export async function loadNegotiationCatalog(): Promise<NegotiationCatalog> {
  const dir = fileURLToPath(new URL('./data/negotiation/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'profiles.json')).json();
  return parseNegotiationCatalog(catalog);
}

/** Validates raw negotiation data and returns its typed catalog representation. */
export function parseNegotiationCatalog(value: unknown): NegotiationCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid negotiation catalog: ${details}`);
  }
  const catalog = value;
  const ids = new Set<string>();
  for (const [index, profile] of catalog.profiles.entries()) {
    if (ids.has(profile.id)) {
      throw new TypeError(
        `negotiation.profiles[${index}].id duplicates "${profile.id}"`,
      );
    }
    ids.add(profile.id);
  }
  return catalog;
}
