/** Loads and validates credit, insurance, and program terms used by farm finance. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type FinanceCatalog, FinanceCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(FinanceCatalogSchema);

/** Loads the bundled finance catalog used to configure financial rules. */
export async function loadFinanceCatalog(): Promise<FinanceCatalog> {
  const dir = fileURLToPath(new URL('./data/finance/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'finance.json')).json();
  return parseFinanceCatalog(catalog);
}

/** Validates raw finance data and returns its typed catalog representation. */
export function parseFinanceCatalog(value: unknown): FinanceCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map((e) => `${e.instancePath || '/'} ${e.message ?? 'is invalid'}`)
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid finance catalog: ${details}`);
  }
  return value as FinanceCatalog;
}
