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
