/** Loads and validates provenance-tagged realism parameters used across simulation systems. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type RealismCatalog, RealismCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
/** Loads the bundled realism catalogs that tune simulation behavior. */
export async function loadRealismCatalogs(): Promise<RealismCatalog[]> {
  const dir = fileURLToPath(new URL('./data/realism/', import.meta.url));
  const files: string[] = [];
  for await (const file of new Bun.Glob('*.json').scan({
    cwd: dir,
    onlyFiles: true,
  })) {
    files.push(file);
  }
  files.sort();
  const catalogs: RealismCatalog[] = [];
  for (const file of files) {
    const catalog: unknown = await Bun.file(join(dir, file)).json();
    catalogs.push(parseRealismCatalog(catalog));
  }
  return catalogs;
}

/** Validates raw realism data and returns its typed catalog representation. */
export function parseRealismCatalog(value: unknown): RealismCatalog {
  return validateCatalogValue<RealismCatalog>(
    RealismCatalogSchema,
    value,
    'realism catalog',
  );
}

/**
 * Requires the `seed_skus` realism rows to match exactly the shipped seed and
 * plug products: the domain cannot silently fall back to a placeholder rule or
 * drift away from the product catalog.
 */
export function assertSeedSkuCoverage(
  catalogs: readonly RealismCatalog[],
  productIds: readonly string[],
): void {
  const seedSku = catalogs.find((catalog) => catalog.domain === 'seed_skus');
  if (seedSku === undefined) {
    throw new TypeError('realism catalog seed_skus is missing');
  }
  const rows = new Set(seedSku.rules.map((rule) => rule.id));
  const expected = new Set(
    productIds.filter((id) => id.startsWith('seed-') || id.startsWith('plug-')),
  );
  const missing = [...expected].filter((id) => !rows.has(id)).sort();
  const phantom = [...rows].filter((id) => !expected.has(id)).sort();
  if (missing.length > 0 || phantom.length > 0) {
    throw new TypeError(
      `seed_skus coverage mismatch: missing=${missing.join(',') || 'none'}; phantom=${phantom.join(',') || 'none'}`,
    );
  }
}
