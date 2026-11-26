/** Loads and validates animal definitions used to initialize and manage livestock. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type AnimalCatalog, AnimalCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Animals, apiary, genetics]]
/** Loads the single animals catalog file and validates it. */
export async function loadAnimalCatalog(): Promise<AnimalCatalog> {
  const directory = fileURLToPath(new URL('./data/animals/', import.meta.url));
  const file = 'animals.json';
  const catalog: unknown = await Bun.file(join(directory, file)).json();
  return parseAnimalCatalog(catalog);
}

/** Validates the explicit animal catalog and rejects duplicate IDs. */
export function parseAnimalCatalog(value: unknown): AnimalCatalog {
  const catalog = validateCatalogValue<AnimalCatalog>(
    AnimalCatalogSchema,
    value,
    'animal catalog',
  );
  const ids = new Set<string>();
  for (const animal of catalog.animals) {
    if (ids.has(animal.id)) {
      throw new TypeError(`Duplicate animal ID: ${animal.id}`);
    }
    ids.add(animal.id);
  }

  const speciesIds = new Set<string>(
    catalog.animals.map((animal) => animal.id),
  );
  const facilityIds = new Set<string>();
  for (const facility of catalog.manure_facilities) {
    if (facilityIds.has(facility.id)) {
      throw new TypeError(`Duplicate manure facility ID: ${facility.id}`);
    }
    if (!speciesIds.has(facility.species_id)) {
      throw new TypeError(
        `Manure facility ${facility.id} references unknown species ${facility.species_id}`,
      );
    }
    facilityIds.add(facility.id);
  }
  return catalog;
}
