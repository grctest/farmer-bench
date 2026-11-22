/** Loads and validates bee-colony and forage data used by apiary systems. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ApiaryCatalog, ApiaryCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Animals, apiary, genetics]]
/** Loads the bundled apiary catalog used to configure bee simulation rules. */
export async function loadApiaryCatalog(): Promise<ApiaryCatalog> {
  const dir = fileURLToPath(new URL('./data/apiary/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'apiary.json')).json();
  return parseApiaryCatalog(catalog);
}

/** Validates raw apiary data and returns its typed catalog representation. */
export function parseApiaryCatalog(value: unknown): ApiaryCatalog {
  return validateCatalogValue<ApiaryCatalog>(
    ApiaryCatalogSchema,
    value,
    'apiary catalog',
  );
}
