/**
 * Catalog crop base-price authority.
 *
 * Purpose: one list of every crop `base_price` shipped in
 * `catalog/data/crops/*.json`, so the market fallback profile, the
 * provisional register and the constant inventory all read the same numbers
 * instead of re-typing code literals. Owner: catalog. Sync: adding a crop
 * base price requires adding its file import here; `assertCropBasePricesRegistered`
 * fails bundle assembly when a catalog crop has no matching provisional row.
 */
import alfalfaCatalog from './data/crops/alfalfa.json' with { type: 'json' };
import barleyCatalog from './data/crops/barley.json' with { type: 'json' };
import canolaCatalog from './data/crops/canola.json' with { type: 'json' };
import cornCatalog from './data/crops/corn.json' with { type: 'json' };
import cornEarlyCatalog from './data/crops/corn_early.json' with {
  type: 'json',
};
import cutFlowersCatalog from './data/crops/cut_flowers.json' with {
  type: 'json',
};
import dryBeanCatalog from './data/crops/dry_bean.json' with { type: 'json' };
import oatsCatalog from './data/crops/oats.json' with { type: 'json' };
import potatoCatalog from './data/crops/potato.json' with { type: 'json' };
import pumpkinCatalog from './data/crops/pumpkin.json' with { type: 'json' };
import sorghumCatalog from './data/crops/sorghum.json' with { type: 'json' };
import soybeanCatalog from './data/crops/soybean.json' with { type: 'json' };
import sugarBeetCatalog from './data/crops/sugar_beet.json' with {
  type: 'json',
};
import sunflowerCatalog from './data/crops/sunflower.json' with {
  type: 'json',
};
import sunflowerFlowersCatalog from './data/crops/sunflower_flowers.json' with {
  type: 'json',
};
import winterWheatCatalog from './data/crops/winter_wheat.json' with {
  type: 'json',
};

/** One crop base price read from a shipped catalog file. */
export interface CatalogCropBasePrice {
  /** Catalog crop file id (for example `winter_wheat`). */
  readonly cropId: string;
  /** Market register key the quote is priced under (for example `wheat`). */
  readonly marketCrop: string;
  readonly amountCents: number;
  /** Catalog `base_price.unit` (bu, t, lb, cwt or bunch). */
  readonly unit: string;
}

const CROP_CATALOG_FILES: readonly (readonly [string, unknown])[] = [
  ['alfalfa', alfalfaCatalog],
  ['barley', barleyCatalog],
  ['canola', canolaCatalog],
  ['corn', cornCatalog],
  ['corn_early', cornEarlyCatalog],
  ['cut_flowers', cutFlowersCatalog],
  ['dry_bean', dryBeanCatalog],
  ['oats', oatsCatalog],
  ['potato', potatoCatalog],
  ['pumpkin', pumpkinCatalog],
  ['sorghum', sorghumCatalog],
  ['soybean', soybeanCatalog],
  ['sugar_beet', sugarBeetCatalog],
  ['sunflower', sunflowerCatalog],
  ['sunflower_flowers', sunflowerFlowersCatalog],
  ['winter_wheat', winterWheatCatalog],
];

/** Mirrors `marketCrop` in `engine/markets.ts` without importing the engine. */
function catalogMarketCrop(cropId: string): string {
  if (cropId === 'corn_early') return 'corn';
  if (cropId === 'winter_wheat') return 'wheat';
  return cropId;
}

/** Every shipped crop base price in catalog file-id order. */
export const CATALOG_CROP_BASE_PRICES: readonly CatalogCropBasePrice[] =
  CROP_CATALOG_FILES.flatMap(([cropId, raw]) => {
    const row = raw as {
      readonly base_price?: {
        readonly amount_cents?: unknown;
        readonly unit?: unknown;
      } | null;
    };
    const basePrice = row.base_price;
    if (
      basePrice === null ||
      basePrice === undefined ||
      typeof basePrice.amount_cents !== 'number' ||
      typeof basePrice.unit !== 'string'
    ) {
      return [];
    }
    return [
      {
        cropId,
        marketCrop: catalogMarketCrop(cropId),
        amountCents: basePrice.amount_cents,
        unit: basePrice.unit,
      },
    ];
  });

/** Stable provisional-register constant id for one crop base price. */
export function cropBasePriceConstantId(cropId: string): string {
  return `crop-base-price-${cropId}`;
}

/**
 * Returns the catalog base price for a market crop key. The canonical crop
 * file (`corn` rather than `corn_early`) wins when two files alias one market
 * register key.
 */
export function catalogBasePriceForMarket(
  crop: string,
): CatalogCropBasePrice | undefined {
  const matches = CATALOG_CROP_BASE_PRICES.filter(
    (row) => row.marketCrop === crop || row.cropId === crop,
  );
  return matches.find((row) => row.cropId === row.marketCrop) ?? matches[0];
}
