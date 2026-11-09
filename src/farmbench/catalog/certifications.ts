/** Loads and validates certification programs, transition terms and premiums. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import {
  type CertificationCatalog,
  CertificationCatalogSchema,
  CROP_IDS,
} from './schemas.ts';

const validateCertificationCatalogSchema = new Ajv({
  allErrors: true,
}).compile(CertificationCatalogSchema);

/** Loads the certification catalog file and validates it. */
export async function loadCertificationCatalog(): Promise<CertificationCatalog> {
  const directory = fileURLToPath(
    new URL('./data/certifications/', import.meta.url),
  );
  const catalog: unknown = await Bun.file(
    join(directory, 'certifications.json'),
  ).json();
  return parseCertificationCatalog(catalog);
}

/** Validates the certification catalog and its cross-references. */
export function parseCertificationCatalog(
  value: unknown,
): CertificationCatalog {
  if (!validateCertificationCatalogSchema(value)) {
    const details =
      validateCertificationCatalogSchema.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid certification catalog: ${details}`);
  }
  const catalog = value as CertificationCatalog;
  const ids = new Set<string>();
  for (const certification of catalog.certifications) {
    if (ids.has(certification.id)) {
      throw new TypeError(`Duplicate certification ID: ${certification.id}`);
    }
    ids.add(certification.id);
    for (const cropId of certification.crop_ids) {
      if (
        cropId !== '*' &&
        !CROP_IDS.includes(cropId as (typeof CROP_IDS)[number])
      ) {
        throw new TypeError(
          `Certification ${certification.id} references unknown crop: ${cropId}`,
        );
      }
    }
  }
  return catalog;
}
