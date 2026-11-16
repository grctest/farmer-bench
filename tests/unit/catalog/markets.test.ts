/** Market catalog channels. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadMarketCatalog,
  parseMarketCatalog,
} from '../../../src/farmbench/catalog/markets.ts';
import { CROP_IDS } from '../../../src/farmbench/catalog/schemas.ts';

/** Every crop has a sales channel; cooperative and contract slot rules exist. */
// @lat: [[unit-catalog#Catalog unit tests#market catalog channels]]
describe('market catalog channels', () => {
  test('every canonical crop has at least one sales channel with slots', async () => {
    const catalog = await loadMarketCatalog();
    for (const cropId of CROP_IDS) {
      const channels = catalog.channels.filter(
        (channel) =>
          channel.crop_ids.includes(cropId) || channel.crop_ids.includes('*'),
      );
      expect(channels.length).toBeGreaterThan(0);
    }
    for (const channel of catalog.channels) {
      expect(channel.delivery_slots.length).toBeGreaterThan(0);
    }
    const coop = catalog.channels.find(
      (channel) => channel.channel_type === 'coop',
    );
    expect(coop?.delivery_slots.length).toBeGreaterThan(0);
  });

  test('rejects crops with no sale channel', async () => {
    const input = await loadMarketCatalog();
    const stranded = structuredClone(input);
    for (const channel of stranded.channels) {
      channel.crop_ids = channel.crop_ids.filter((id) => id !== 'canola');
    }
    expect(() => parseMarketCatalog(stranded)).toThrow(/has no sale channel/);
  });

  test('rejects channels without delivery slots', async () => {
    const input = await loadMarketCatalog();
    const bad = structuredClone(input);
    const first = bad.channels[0];
    if (first === undefined) throw new Error('Market fixture has no channels');
    first.delivery_slots = [];
    expect(() => parseMarketCatalog(bad)).toThrow(/at least one delivery slot/);
  });

  test('rejects unknown crop references', async () => {
    const input = await loadMarketCatalog();
    const bad = structuredClone(input);
    const first = bad.channels[0];
    if (first === undefined) throw new Error('Market fixture has no channels');
    first.crop_ids = ['wheat'];
    expect(() => parseMarketCatalog(bad)).toThrow(/unknown crop/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CROP_IDS).not.toBeAny();
expectTypeOf(loadMarketCatalog).not.toBeAny();
expectTypeOf(parseMarketCatalog).not.toBeAny();
