/** Loads and validates the first-class neighbours and community organisations. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type CommunityCatalog, CommunityCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(CommunityCatalogSchema);

/** Loads the bundled community catalog used to seed the starting neighbours. */
export async function loadCommunityCatalog(): Promise<CommunityCatalog> {
  const dir = fileURLToPath(new URL('./data/community/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'neighbours.json')).json();
  return parseCommunityCatalog(catalog);
}

/** Validates raw community data and returns its typed catalog representation. */
export function parseCommunityCatalog(value: unknown): CommunityCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (validationError) =>
            `${validationError.instancePath || '/'} ${validationError.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid community catalog: ${details}`);
  }
  const catalog = value as CommunityCatalog;
  assertCommunityReferences(catalog);
  return catalog;
}

/** Enforces unique neighbour ids and non-empty identity fields. */
function assertCommunityReferences(catalog: CommunityCatalog): void {
  const ids = new Set<string>();
  for (const [index, neighbour] of catalog.neighbours.entries()) {
    if (ids.has(neighbour.id)) {
      throw new TypeError(
        `community.neighbours[${index}].id duplicates "${neighbour.id}"`,
      );
    }
    ids.add(neighbour.id);
    if (neighbour.name.trim().length === 0) {
      throw new TypeError(
        `community.neighbours[${index}].name must be non-empty`,
      );
    }
  }
  if (catalog.neighbours.length === 0) {
    throw new TypeError('community.neighbours must list at least one entity');
  }
}
