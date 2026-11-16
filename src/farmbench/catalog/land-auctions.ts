/** Loads and validates land-auction and rent-renewal lots. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type LandAuctionCatalog,
  LandAuctionCatalogSchema,
} from './schemas.ts';
import { sharedAjv } from './validate.ts';

const validate = sharedAjv.compile<LandAuctionCatalog>(
  LandAuctionCatalogSchema,
);

// @lat: [[catalog-domains#Catalog domains#Products, markets, and finance]]
/** Loads the bundled land-auction catalog. */
export async function loadLandAuctionCatalog(): Promise<LandAuctionCatalog> {
  const dir = fileURLToPath(new URL('./data/land-auctions/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'auctions.json')).json();
  return parseLandAuctionCatalog(catalog);
}

/** Validates raw auction data and returns its typed catalog representation. */
export function parseLandAuctionCatalog(value: unknown): LandAuctionCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid land auction catalog: ${details}`);
  }
  const catalog = value;
  const ids = new Set<string>();
  for (const [index, auction] of catalog.auctions.entries()) {
    if (ids.has(auction.id)) {
      throw new TypeError(
        `land-auctions.auctions[${index}].id duplicates "${auction.id}"`,
      );
    }
    if (auction.closes_day < auction.opens_day) {
      throw new TypeError(
        `land-auctions.auctions[${index}].closes_day must not precede opens_day`,
      );
    }
    ids.add(auction.id);
  }
  return catalog;
}
