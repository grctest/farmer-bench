/** Loads and validates land-auction and rent-renewal lots. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FarmBenchValidationError } from '../core/errors.ts';
import {
  type LandAuctionCatalog,
  LandAuctionCatalogSchema,
} from './schemas.ts';
import { readCatalogJson, validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Products, markets, and finance]]
/** Loads the bundled land-auction catalog. */
export async function loadLandAuctionCatalog(): Promise<LandAuctionCatalog> {
  const dir = fileURLToPath(new URL('./data/land-auctions/', import.meta.url));
  const catalog: unknown = await readCatalogJson(join(dir, 'auctions.json'));
  return parseLandAuctionCatalog(catalog);
}

/** Validates raw auction data and returns its typed catalog representation. */
export function parseLandAuctionCatalog(value: unknown): LandAuctionCatalog {
  const catalog = validateCatalogValue<LandAuctionCatalog>(
    LandAuctionCatalogSchema,
    value,
    'land auction catalog',
  );
  const ids = new Set<string>();
  for (const [index, auction] of catalog.auctions.entries()) {
    if (ids.has(auction.id)) {
      throw new FarmBenchValidationError(
        `land-auctions.auctions[${index}].id duplicates "${auction.id}"`,
      );
    }
    if (auction.closes_day < auction.opens_day) {
      throw new FarmBenchValidationError(
        `land-auctions.auctions[${index}].closes_day must not precede opens_day`,
      );
    }
    ids.add(auction.id);
  }
  return catalog;
}
