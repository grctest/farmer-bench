/** Loads and validates commodity prices, market channels, and delivery constraints. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CROP_IDS,
  type MarketCatalog,
  MarketCatalogSchema,
} from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Products, markets, and finance]]
/** Loads the single markets catalog file and validates it. */
export async function loadMarketCatalog(): Promise<MarketCatalog> {
  const directory = fileURLToPath(new URL('./data/markets/', import.meta.url));
  const catalog: unknown = await Bun.file(
    join(directory, 'markets.json'),
  ).json();
  return parseMarketCatalog(catalog);
}

/** Validates the market catalog and checks cross-references. */
export function parseMarketCatalog(value: unknown): MarketCatalog {
  const catalog = validateCatalogValue<MarketCatalog>(
    MarketCatalogSchema,
    value,
    'market catalog',
  );
  const ids = new Set<string>();
  for (const channel of catalog.channels) {
    if (ids.has(channel.id)) {
      throw new TypeError(`Duplicate market channel ID: ${channel.id}`);
    }
    ids.add(channel.id);
    for (const cropId of channel.crop_ids) {
      if (
        cropId !== '*' &&
        !CROP_IDS.includes(cropId as (typeof CROP_IDS)[number])
      ) {
        throw new TypeError(
          `Market channel ${channel.id} references unknown crop: ${cropId}`,
        );
      }
    }
  }

  const processorIds = new Set<string>();
  for (const processor of catalog.processors ?? []) {
    if (processorIds.has(processor.id)) {
      throw new TypeError(`Duplicate processor ID: ${processor.id}`);
    }
    processorIds.add(processor.id);
    if (processor.reputation_key !== `processor:${processor.id}`) {
      throw new TypeError(
        `Processor ${processor.id} declares an invalid reputation key: ${processor.reputation_key}`,
      );
    }
  }

  for (const cropId of CROP_IDS) {
    const hasChannel = catalog.channels.some(
      (channel) =>
        channel.crop_ids.includes(cropId) || channel.crop_ids.includes('*'),
    );
    if (!hasChannel) {
      throw new TypeError(`Crop ${cropId} has no sale channel`);
    }
  }

  const processedGoodIds = new Set<string>();
  for (const good of catalog.processed_goods ?? []) {
    if (processedGoodIds.has(good.product_id)) {
      throw new TypeError(
        `Duplicate processed-good product ID: ${good.product_id}`,
      );
    }
    processedGoodIds.add(good.product_id);
  }

  assertChannelSlotRules(catalog);

  return catalog;
}

/**
 * Enforces slot rules: every channel declares at least one delivery slot,
 * and co-op/contract channels declare explicit slot throughput.
 */
function assertChannelSlotRules(catalog: MarketCatalog): void {
  for (const channel of catalog.channels) {
    if (channel.delivery_slots.length === 0) {
      throw new TypeError(
        `Market channel ${channel.id} must declare at least one delivery slot`,
      );
    }
    if (
      (channel.channel_type === 'coop' ||
        channel.channel_type === 'contract') &&
      channel.delivery_slots.length === 0
    ) {
      throw new TypeError(
        `Market channel ${channel.id} (${channel.channel_type}) must declare contract slot rules`,
      );
    }
  }
}
