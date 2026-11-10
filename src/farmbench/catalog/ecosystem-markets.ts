/** Loads and validates the ecosystem-market catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import {
  type EcosystemMarketCatalog,
  EcosystemMarketCatalogSchema,
} from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(
  EcosystemMarketCatalogSchema,
);

/** Loads the bundled ecosystem-market catalog. */
export async function loadEcosystemMarketCatalog(): Promise<EcosystemMarketCatalog> {
  const dir = fileURLToPath(
    new URL('./data/ecosystem-markets/', import.meta.url),
  );
  const catalog: unknown = await Bun.file(join(dir, 'programs.json')).json();
  return parseEcosystemMarketCatalog(catalog);
}

/** Validates raw ecosystem-market data and returns its typed catalog representation. */
export function parseEcosystemMarketCatalog(
  value: unknown,
): EcosystemMarketCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid ecosystem-market catalog: ${details}`);
  }
  const catalog = value as EcosystemMarketCatalog;
  const ids = new Set<string>();
  for (const [index, program] of catalog.programs.entries()) {
    if (ids.has(program.id)) {
      throw new TypeError(
        `ecosystem-markets.programs[${index}].id duplicates "${program.id}"`,
      );
    }
    ids.add(program.id);
  }
  return catalog;
}
