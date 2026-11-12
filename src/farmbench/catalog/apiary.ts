/** Loads and validates bee-colony and forage data used by apiary systems. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type ApiaryCatalog, ApiaryCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(ApiaryCatalogSchema);

/** Loads the bundled apiary catalog used to configure bee simulation rules. */
export async function loadApiaryCatalog(): Promise<ApiaryCatalog> {
  const dir = fileURLToPath(new URL('./data/apiary/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'apiary.json')).json();
  return parseApiaryCatalog(catalog);
}

/** Validates raw apiary data and returns its typed catalog representation. */
export function parseApiaryCatalog(value: unknown): ApiaryCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (validationError) =>
            `${validationError.instancePath || '/'} ${validationError.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid apiary catalog: ${details}`);
  }
  return value as ApiaryCatalog;
}
