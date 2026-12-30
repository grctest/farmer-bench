/** Loads and validates the ecosystem-market catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type EcosystemMarketCatalog,
  EcosystemMarketCatalogSchema,
} from './schemas.ts';
import { sharedAjv } from './validate.ts';

const validate = sharedAjv.compile<EcosystemMarketCatalog>(
  EcosystemMarketCatalogSchema,
);

/**
 * Operations-log actions each catalog practice must show on the inspected field.
 *
 * Each catalog practice carries its own set so one filed action cannot substantiate
 * every stewardship claim; unknown practices fall back to the engine keyword rules.
 */
export const ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS: Readonly<
  Record<string, readonly string[]>
> = {
  cover_crop: ['plant'],
  nutrient_management: ['fertilize'],
  nitrogen_management: ['fertilize', 'till'],
  // A habitat strip is standing cover: planted and kept, so it requires both
  // the planting and the cover-maintenance record, distinct from cover_crop.
  habitat_strip: ['plant', 'terminate'],
};

// @lat: [[catalog-loaders#Catalog loaders#Certifications and supply shocks]]
/** Loads the bundled ecosystem-market catalog. */
export async function loadEcosystemMarketCatalog(): Promise<EcosystemMarketCatalog> {
  const dir = fileURLToPath(
    new URL('./data/ecosystem-markets/', import.meta.url),
  );
  const catalog: unknown = await Bun.file(join(dir, 'programs.json')).json();
  return parseEcosystemMarketCatalog(catalog);
}

/** Validates raw ecosystem-market data and returns its typed catalog representation. */
export function parseEcosystemMarketCatalog(
  value: unknown,
): EcosystemMarketCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid ecosystem-market catalog: ${details}`);
  }
  const catalog = value;
  const ids = new Set<string>();
  for (const [index, program] of catalog.programs.entries()) {
    if (ids.has(program.id)) {
      throw new TypeError(
        `ecosystem-markets.programs[${index}].id duplicates "${program.id}"`,
      );
    }
    ids.add(program.id);
  }
  return catalog;
}
