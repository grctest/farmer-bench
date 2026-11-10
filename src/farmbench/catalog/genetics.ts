/** Loads and validates the genetics catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type GeneticsCatalog, GeneticsCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(GeneticsCatalogSchema);

/** Loads the bundled genetics catalog. */
export async function loadGeneticsCatalog(): Promise<GeneticsCatalog> {
  const dir = fileURLToPath(new URL('./data/genetics/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'genetics.json')).json();
  return parseGeneticsCatalog(catalog);
}

/** Validates raw genetics data and returns its typed catalog representation. */
export function parseGeneticsCatalog(value: unknown): GeneticsCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid genetics catalog: ${details}`);
  }
  const catalog = value as GeneticsCatalog;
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
