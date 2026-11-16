/** Loads and validates the management-zone catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type ManagementZoneCatalog,
  ManagementZoneCatalogSchema,
} from './schemas.ts';
import { sharedAjv } from './validate.ts';

const validate = sharedAjv.compile<ManagementZoneCatalog>(
  ManagementZoneCatalogSchema,
);

// @lat: [[catalog-loaders#Catalog loaders#Chains, parcels, and zones]]
/** Loads the bundled management-zone catalog. */
export async function loadManagementZoneCatalog(): Promise<ManagementZoneCatalog> {
  const dir = fileURLToPath(
    new URL('./data/management-zones/', import.meta.url),
  );
  const catalog: unknown = await Bun.file(join(dir, 'zones.json')).json();
  return parseManagementZoneCatalog(catalog);
}

/** Validates raw management-zone data and returns its typed catalog representation. */
export function parseManagementZoneCatalog(
  value: unknown,
): ManagementZoneCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid management-zone catalog: ${details}`);
  }
  const catalog = value;
  const ids = new Set<string>();
  for (const [index, template] of catalog.templates.entries()) {
    if (ids.has(template.id)) {
      throw new TypeError(
        `management-zones.templates[${index}].id duplicates "${template.id}"`,
      );
    }
    if (template.max_slope_pct < template.min_slope_pct) {
      throw new TypeError(
        `management-zones.templates[${index}] max slope precedes min slope`,
      );
    }
    ids.add(template.id);
  }
  return catalog;
}
