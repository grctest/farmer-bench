/** Loads and validates the climate catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ClimateCatalog, ClimateCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[weather#Weather and climate#Climate regimes]]
/** Loads the bundled climate catalog. */
export async function loadClimateCatalog(): Promise<ClimateCatalog> {
  const dir = fileURLToPath(new URL('./data/climate/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'regimes.json')).json();
  return parseClimateCatalog(catalog);
}

/** Validates raw climate data and returns its typed catalog representation. */
export function parseClimateCatalog(value: unknown): ClimateCatalog {
  const catalog = validateCatalogValue<ClimateCatalog>(
    ClimateCatalogSchema,
    value,
    'climate catalog',
  );
  const ids = new Set<string>();
  let annualProbabilitySum = 0;
  for (const [index, regime] of catalog.regimes.entries()) {
    if (ids.has(regime.id)) {
      throw new TypeError(
        `climate.regimes[${index}].id duplicates "${regime.id}"`,
      );
    }
    if (regime.max_years < regime.min_years) {
      throw new TypeError(
        `climate.regimes[${index}] max years precedes min years`,
      );
    }
    annualProbabilitySum += regime.annual_probability;
    ids.add(regime.id);
  }
  if (Math.abs(annualProbabilitySum - 1) > 1e-9) {
    throw new TypeError(
      `climate.regimes annual_probability must sum to 1 (got ${annualProbabilitySum})`,
    );
  }
  return catalog;
}
