/** Loads and validates the options catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type OptionsCatalog, OptionsCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(OptionsCatalogSchema);

/** Loads the bundled options catalog. */
export async function loadOptionsCatalog(): Promise<OptionsCatalog> {
  const dir = fileURLToPath(new URL('./data/options/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'contracts.json')).json();
  return parseOptionsCatalog(catalog);
}

/** Validates raw options data and returns its typed catalog representation. */
export function parseOptionsCatalog(value: unknown): OptionsCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid options catalog: ${details}`);
  }
  const catalog = value as OptionsCatalog;
  const ids = new Set<string>();
  for (const [index, contract] of catalog.contracts.entries()) {
    if (ids.has(contract.id)) {
      throw new TypeError(
        `options.contracts[${index}].id duplicates "${contract.id}"`,
      );
    }
    if (contract.max_strike_cents < contract.min_strike_cents) {
      throw new TypeError(
        `options.contracts[${index}] max strike precedes min strike`,
      );
    }
    ids.add(contract.id);
  }
  return catalog;
}
