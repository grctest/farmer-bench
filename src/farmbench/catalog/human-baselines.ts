/** Loads and validates the human-baseline catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type HumanBaselineCatalog,
  HumanBaselineCatalogSchema,
} from './schemas.ts';
import { sharedAjv } from './validate.ts';

const validate = sharedAjv.compile<HumanBaselineCatalog>(
  HumanBaselineCatalogSchema,
);

// @lat: [[catalog-loaders#Catalog loaders#Certifications and supply shocks]]
/** Loads the bundled human-baseline catalog. */
export async function loadHumanBaselineCatalog(): Promise<HumanBaselineCatalog> {
  const dir = fileURLToPath(
    new URL('./data/human-baselines/', import.meta.url),
  );
  const catalog: unknown = await Bun.file(join(dir, 'cohorts.json')).json();
  return parseHumanBaselineCatalog(catalog);
}

/** Validates raw human-baseline data and returns its typed catalog representation. */
export function parseHumanBaselineCatalog(
  value: unknown,
): HumanBaselineCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid human-baseline catalog: ${details}`);
  }
  const catalog = value;
  const ids = new Set<string>();
  for (const [index, cohort] of catalog.cohorts.entries()) {
    if (ids.has(cohort.id)) {
      throw new TypeError(
        `human-baselines.cohorts[${index}].id duplicates "${cohort.id}"`,
      );
    }
    ids.add(cohort.id);
  }
  return catalog;
}
