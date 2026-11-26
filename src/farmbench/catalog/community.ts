/** Loads and validates neighbours, community organisations and named lessors. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type CommunityCatalog, CommunityCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Community and competitors]]
/** Loads the bundled community catalog used to seed the starting neighbours. */
export async function loadCommunityCatalog(): Promise<CommunityCatalog> {
  const dir = fileURLToPath(new URL('./data/community/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'neighbours.json')).json();
  const landlordsFile: unknown = await Bun.file(
    join(dir, 'landlords.json'),
  ).json();
  const landlords =
    typeof landlordsFile === 'object' &&
    landlordsFile !== null &&
    Array.isArray((landlordsFile as { landlords?: unknown }).landlords)
      ? (landlordsFile as { landlords: unknown }).landlords
      : [];
  return parseCommunityCatalog({
    ...(catalog as Record<string, unknown>),
    landlords,
  });
}

/** Validates raw community data and returns its typed catalog representation. */
export function parseCommunityCatalog(value: unknown): CommunityCatalog {
  const catalog = validateCatalogValue<CommunityCatalog>(
    CommunityCatalogSchema,
    value,
    'community catalog',
  );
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
  const landlordIds = new Set<string>();
  for (const [index, landlord] of (catalog.landlords ?? []).entries()) {
    if (landlordIds.has(landlord.id) || ids.has(landlord.id)) {
      throw new TypeError(
        `community.landlords[${index}].id duplicates "${landlord.id}"`,
      );
    }
    landlordIds.add(landlord.id);
    if (landlord.name.trim().length === 0) {
      throw new TypeError(
        `community.landlords[${index}].name must be non-empty`,
      );
    }
  }
}
