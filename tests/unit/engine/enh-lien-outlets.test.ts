/** Enhanced audit: market-channel settlement outlets honour the collateral lien. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';

// @lat: [[unit-engine#Engine unit tests#enh-lien-outlets]]
type Catalog = Awaited<ReturnType<typeof createRun>>['catalog'];
type Channel = Catalog['markets']['channels'][number];

const sellDirectTool = marketChannelsToolEntries.find(
  (entry) => entry.tool.name === 'sell_direct',
)?.tool;
if (sellDirectTool === undefined) throw new Error('sell_direct missing');

/**
 * Direct fruit channel used by the forced-sale tests. Purpose: apple is a
 * perennial lot, and no shipped channel lists it, so the disposal path needs
 * a channel that accepts the crop and refuses the sample grade.
 */
const FRUIT_CHANNEL: Channel = {
  id: 'test_fruit_direct',
  name: 'Test fruit buyer',
  channel_type: 'direct',
  crop_ids: ['apple'],
  delivery_slots: ['afternoon'],
  accepted_grades: ['grade_1'],
  provenance: { source: 'estimate', confidence: 'low' },
};

function catalogWithFruitChannel(catalog: Catalog): Catalog {
  return {
    ...catalog,
    markets: {
      ...catalog.markets,
      channels: [...catalog.markets.channels, FRUIT_CHANNEL],
    },
  };
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

function withPledge(state: FarmState, lotId: string): FarmState {
  return {
    ...state,
    programsState: {
      applications: [`collateral_pledge:${lotId}`],
      funds: state.programsState?.funds ?? {},
    },
  };
}

const APPLE_LOT: FarmState['inventory'][number] = {
  id: 'L-APPLES-SAMPLE',
  productId: 'apple',
  quantity: 100,
  unit: 'lb',
  valueCents: 10_000,
  grade: 'sample',
};

function eggLot(id: string): FarmState['inventory'][number] {
  return {
    id,
    productId: 'eggs',
    quantity: 24,
    unit: 'egg',
    valueCents: 480,
    origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
  };
}

describe('forced-sale disposal honours the lien', () => {
  test('an unpledged refused fruit lot still disposes through the outlet', async () => {
    const run = await createRun({ seed: 'enh-lien-dispose-clean' });
    const catalog = catalogWithFruitChannel(run.catalog);
    const state = withLot(run.state, APPLE_LOT);
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const result = sellDirectTool.invoke(
      state,
      { channel: FRUIT_CHANNEL.id, crop: 'apple', quantity: 10 },
      { catalog, seed: run.seed },
    );
    expect(result.code).toBe('OK');
    expect(result.data as Record<string, unknown>).toMatchObject({
      outlet: 'forced_sale',
      disposal: true,
    });
    expect(
      result.state.inventory.some((lot) => lot.id === APPLE_LOT.id),
    ).toBe(false);
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBeLessThan(
      cashBefore,
    );
  });

  test('a pledged refused fruit lot is refused with no cash or inventory movement', async () => {
    const run = await createRun({ seed: 'enh-lien-dispose-pledged' });
    const catalog = catalogWithFruitChannel(run.catalog);
    const pledged = withPledge(withLot(run.state, APPLE_LOT), APPLE_LOT.id);
    const cashBefore = accountBalanceCents(pledged.ledger, 'cash');
    const result = sellDirectTool.invoke(
      pledged,
      { channel: FRUIT_CHANNEL.id, crop: 'apple', quantity: 10 },
      { catalog, seed: run.seed },
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.data as Record<string, unknown>).toMatchObject({
      lotId: APPLE_LOT.id,
      enablingTool: 'pay_off_lien',
    });
    expect(result.state).toBe(pledged);
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(cashBefore);
    expect(result.state.inventory).toBe(pledged.inventory);
  });

  test('a pledged lot named explicitly is refused before its disposal', async () => {
    const run = await createRun({ seed: 'enh-lien-dispose-named' });
    const catalog = catalogWithFruitChannel(run.catalog);
    const pledged = withPledge(withLot(run.state, APPLE_LOT), APPLE_LOT.id);
    const result = sellDirectTool.invoke(
      pledged,
      {
        channel: FRUIT_CHANNEL.id,
        crop: 'apple',
        quantity: 10,
        lotId: APPLE_LOT.id,
      },
      { catalog, seed: run.seed },
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.data as Record<string, unknown>).toMatchObject({
      lotId: APPLE_LOT.id,
      enablingTool: 'pay_off_lien',
    });
    expect(result.state).toBe(pledged);
  });
});

describe('livestock product settlement honours every consumed lot', () => {
  test('unpledged egg lots still settle through the direct channel', async () => {
    const run = await createRun({ seed: 'enh-lien-eggs-clean' });
    const state = withLot(run.state, eggLot('L-EGGS-CLEAN'));
    const eggs = (st: typeof state) =>
      st.inventory
        .filter((lot) => lot.productId === 'eggs')
        .reduce((sum, lot) => sum + lot.quantity, 0);
    const eggsBefore = eggs(state);
    const result = sellDirectTool.invoke(
      state,
      { channel: 'direct_csa', crop: 'eggs', quantity: 12 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(result.code).toBe('OK');
    // The settlement consumed egg inventory; cash may net a marketing fee.
    expect(eggs(result.state)).toBeLessThan(eggsBefore);
  });

  test('a pledged lot behind the first matching lot is refused', async () => {
    const run = await createRun({ seed: 'enh-lien-eggs-pledged' });
    const withLots = withLot(
      withLot(run.state, eggLot('L-EGGS-FIRST')),
      eggLot('L-EGGS-PLEDGED'),
    );
    const pledged = withPledge(withLots, 'L-EGGS-PLEDGED');
    const cashBefore = accountBalanceCents(pledged.ledger, 'cash');
    const result = sellDirectTool.invoke(
      pledged,
      { channel: 'direct_csa', crop: 'eggs', quantity: 12 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.data as Record<string, unknown>).toMatchObject({
      lotId: 'L-EGGS-PLEDGED',
      enablingTool: 'pay_off_lien',
    });
    expect(result.state).toBe(pledged);
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(cashBefore);
    expect(result.state.inventory).toBe(pledged.inventory);
  });
});
