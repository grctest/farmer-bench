/** Loads and validates the genetics catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type GeneticsCatalog, GeneticsCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Animals, apiary, genetics]]
/** Loads the bundled genetics catalog. */
export async function loadGeneticsCatalog(): Promise<GeneticsCatalog> {
  const dir = fileURLToPath(new URL('./data/genetics/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'genetics.json')).json();
  return parseGeneticsCatalog(catalog);
}

/** Validates raw genetics data and returns its typed catalog representation. */
export function parseGeneticsCatalog(value: unknown): GeneticsCatalog {
  const catalog = validateCatalogValue<GeneticsCatalog>(
    GeneticsCatalogSchema,
    value,
    'genetics catalog',
  );
  const ids = new Set<string>();
  for (const [index, animal] of catalog.reference_animals.entries()) {
    if (ids.has(animal.id)) {
      throw new TypeError(
        `genetics.reference_animals[${index}].id duplicates "${animal.id}"`,
      );
    }
    const traits = Object.keys(animal.epds);
    if (traits.length === 0 || traits.length > 64) {
      throw new TypeError(
        `genetics.reference_animals[${index}].epds must have 1-64 traits`,
      );
    }
    if (traits.some((trait) => !Number.isFinite(animal.epds[trait]))) {
      throw new TypeError(
        `genetics.reference_animals[${index}].epds must be finite numbers`,
      );
    }
    ids.add(animal.id);
  }
  return catalog;
}
