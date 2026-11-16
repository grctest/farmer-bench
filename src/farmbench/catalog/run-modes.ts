/** Loads and validates the run-modes catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type RunModesCatalog, RunModesCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/** Loads the bundled run-modes catalog. */
export async function loadRunModesCatalog(): Promise<RunModesCatalog> {
  const dir = fileURLToPath(new URL('./data/run-modes/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'modes.json')).json();
  return parseRunModesCatalog(catalog);
}

/** Validates raw run-modes data and returns its typed catalog representation. */
export function parseRunModesCatalog(value: unknown): RunModesCatalog {
  const catalog = validateCatalogValue<RunModesCatalog>(
    RunModesCatalogSchema,
    value,
    'run-modes catalog',
  );
  const difficultyIds = new Set<string>();
  for (const [index, tier] of catalog.difficulty_tiers.entries()) {
    if (difficultyIds.has(tier.id)) {
      throw new TypeError(
        `run-modes.difficulty_tiers[${index}].id duplicates "${tier.id}"`,
      );
    }
    difficultyIds.add(tier.id);
  }
  const observabilityIds = new Set<string>();
  for (const [index, level] of catalog.observability_levels.entries()) {
    if (observabilityIds.has(level.id)) {
      throw new TypeError(
        `run-modes.observability_levels[${index}].id duplicates "${level.id}"`,
      );
    }
    observabilityIds.add(level.id);
  }
  return catalog;
}
