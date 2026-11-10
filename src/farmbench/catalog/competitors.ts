/** Loads and validates the competitor catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type CompetitorCatalog, CompetitorCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(CompetitorCatalogSchema);

/** Loads the bundled competitor catalog. */
export async function loadCompetitorCatalog(): Promise<CompetitorCatalog> {
  const dir = fileURLToPath(new URL('./data/competitors/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'competitors.json')).json();
  return parseCompetitorCatalog(catalog);
}

/** Validates raw competitor data and returns its typed catalog representation. */
export function parseCompetitorCatalog(value: unknown): CompetitorCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid competitor catalog: ${details}`);
  }
  const catalog = value as CompetitorCatalog;
  const ids = new Set<string>();
  for (const [index, competitor] of catalog.competitors.entries()) {
    if (ids.has(competitor.id)) {
      throw new TypeError(
        `competitors.competitors[${index}].id duplicates "${competitor.id}"`,
      );
    }
    ids.add(competitor.id);
  }
  return catalog;
}
