/** Wave B: one lien-aware sale gate answers every consumed-lot sale path. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  COLLATERAL_PLEDGE_PREFIX,
  LIEN_PAYOFF_PREFIX,
  LIEN_RELEASE_PREFIX,
  lienSaleGuard,
  lienSaleStatusForLot,
} from '../../../src/farmbench/engine/lender.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { logisticsToolEntries } from '../../../src/farmbench/tools/registry/logistics.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';

// @lat: [[unit-engine#Engine unit tests#enh-lien-sale-gate]]
type Catalog = Awaited<ReturnType<typeof createRun>>['catalog'];
type Channel = Catalog['markets']['channels'][number];

function toolNamed(entries: typeof marketChannelsToolEntries, name: string) {
  const tool = entries.find((entry) => entry.tool.name === name)?.tool;
  if (tool === undefined) throw new Error(`${name} missing`);
  return tool;
}

const sellDirect = toolNamed(marketChannelsToolEntries, 'sell_direct');
const settleElevator = toolNamed(logisticsToolEntries, 'settle_elevator');

function withLien(
  state: FarmState,
  lotId: string,
  options: { readonly payoff?: boolean; readonly release?: boolean } = {},
): FarmState {
  const applications = [`${COLLATERAL_PLEDGE_PREFIX}${lotId}`];
  if (options.payoff === true) {
    applications.push(`${LIEN_PAYOFF_PREFIX}${lotId}`);
  }
  if (options.release === true) {
    applications.push(`${LIEN_RELEASE_PREFIX}${lotId}`);
  }
  return {
    ...state,
    programsState: {
      applications,
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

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

/**
 * Direct fruit channel used by the forced-sale path. Purpose: apple is a
 * perennial lot that no shipped channel lists, so the disposal path needs a
 * channel that accepts the crop and refuses the sample grade.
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

const APPLE_LOT: FarmState['inventory'][number] = {
  id: 'L-APPLES-SAMPLE',
  productId: 'apple',
  quantity: 100,
  unit: 'lb',
  valueCents: 10_000,
  grade: 'sample',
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

describe('lienSaleStatusForLot', () => {
  test('an unpledged lot is OK and the guard agrees', async () => {
    const run = await createRun({ seed: 'lien-gate-clean' });
    const lotId = run.state.inventory[0]?.id;
    expect(lotId).toBeDefined();
    if (lotId === undefined) return;
    const status = lienSaleStatusForLot(run.state, lotId);
    expect(status).toEqual({
      lotId,
      pledged: false,
      payoffReady: false,
      releaseRequired: false,
      saleBlocked: false,
      code: 'OK',
    });
    expect(status.enablingTool).toBeUndefined();
    expect(
      lienSaleGuard(run.state.programsState?.applications ?? [], lotId),
    ).toEqual({ allowed: true });
  });

  test('a pledged lot is blocked with the structured code and enabling tool', async () => {
    const run = await createRun({ seed: 'lien-gate-pledged' });
    const lotId = run.state.inventory[0]?.id;
    if (lotId === undefined) throw new Error('opening inventory missing');
    const pledged = withLien(run.state, lotId);
    const status = lienSaleStatusForLot(pledged, lotId);
    expect(status).toMatchObject({
      lotId,
      pledged: true,
      payoffReady: false,
      releaseRequired: true,
      saleBlocked: true,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      enablingTool: 'pay_off_lien',
    });
    const guard = lienSaleGuard(
      pledged.programsState?.applications ?? [],
      lotId,
    );
    expect(guard.allowed).toBe(!status.saleBlocked);
    expect(guard.code).toBe(
      status.saleBlocked ? 'SALE_REQUIRES_LIEN_RELEASE' : undefined,
    );
    expect(guard.enablingTool).toBe(status.enablingTool);
  });

  test('payoff moves the next step to release, and release clears the block', async () => {
    const run = await createRun({ seed: 'lien-gate-release' });
    const lotId = run.state.inventory[0]?.id;
    if (lotId === undefined) throw new Error('opening inventory missing');
    const paid = withLien(run.state, lotId, { payoff: true });
    expect(lienSaleStatusForLot(paid, lotId)).toMatchObject({
      pledged: true,
      payoffReady: true,
      releaseRequired: true,
      saleBlocked: true,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      enablingTool: 'release_lien',
    });
    const released = withLien(run.state, lotId, {
      payoff: true,
      release: true,
    });
    const status = lienSaleStatusForLot(released, lotId);
    expect(status).toMatchObject({
      pledged: true,
      payoffReady: true,
      releaseRequired: false,
      saleBlocked: false,
      code: 'OK',
    });
    expect(status.enablingTool).toBeUndefined();
    expect(
      lienSaleGuard(released.programsState?.applications ?? [], lotId).allowed,
    ).toBe(true);
  });
});

describe('every sale path uses the same gate', () => {
  test('direct sale refuses a pledged lot and settles after release', async () => {
    const run = await createRun({ seed: 'lien-gate-direct' });
    const base = withLot(run.state, eggLot('L-EGGS-GATE'));
    const pledged = withLien(base, 'L-EGGS-GATE');
    const status = lienSaleStatusForLot(pledged, 'L-EGGS-GATE');
    const blocked = sellDirect.invoke(
      pledged,
      { channel: 'direct_csa', crop: 'eggs', quantity: 12 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(blocked.code).toBe(status.code);
    expect(blocked.data as Record<string, unknown>).toMatchObject({
      lotId: 'L-EGGS-GATE',
      enablingTool: status.enablingTool,
    });
    expect(blocked.state).toBe(pledged);

    const released = withLien(base, 'L-EGGS-GATE', {
      payoff: true,
      release: true,
    });
    const sold = sellDirect.invoke(
      released,
      { channel: 'direct_csa', crop: 'eggs', quantity: 12 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(sold.code).toBe('OK');
  });

  test('livestock product settlement checks every consumed lot', async () => {
    const run = await createRun({ seed: 'lien-gate-livestock' });
    const withLots = withLot(
      withLot(run.state, eggLot('L-EGGS-FIRST')),
      eggLot('L-EGGS-PLEDGED'),
    );
    const pledged = withLien(withLots, 'L-EGGS-PLEDGED');
    const status = lienSaleStatusForLot(pledged, 'L-EGGS-PLEDGED');
    const blocked = sellDirect.invoke(
      pledged,
      { channel: 'direct_csa', crop: 'eggs', quantity: 12 },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(blocked.code).toBe(status.code);
    expect(blocked.data as Record<string, unknown>).toMatchObject({
      lotId: 'L-EGGS-PLEDGED',
      enablingTool: status.enablingTool,
    });
    expect(blocked.state).toBe(pledged);
  });

  test('forced-sale disposal refuses a pledged lot and disposes after release', async () => {
    const run = await createRun({ seed: 'lien-gate-forced' });
    const catalog = catalogWithFruitChannel(run.catalog);
    const base = withLot(run.state, APPLE_LOT);
    const pledged = withLien(base, APPLE_LOT.id);
    const status = lienSaleStatusForLot(pledged, APPLE_LOT.id);
    const blocked = sellDirect.invoke(
      pledged,
      { channel: FRUIT_CHANNEL.id, crop: 'apple', quantity: 10 },
      { catalog, seed: run.seed },
    );
    expect(blocked.code).toBe(status.code);
    expect(blocked.data as Record<string, unknown>).toMatchObject({
      lotId: APPLE_LOT.id,
      enablingTool: status.enablingTool,
    });
    expect(blocked.state).toBe(pledged);

    const released = withLien(base, APPLE_LOT.id, {
      payoff: true,
      release: true,
    });
    const disposed = sellDirect.invoke(
      released,
      { channel: FRUIT_CHANNEL.id, crop: 'apple', quantity: 10 },
      { catalog, seed: run.seed },
    );
    expect(disposed.code).toBe('OK');
    expect(disposed.data as Record<string, unknown>).toMatchObject({
      outlet: 'forced_sale',
      disposal: true,
    });
    expect(
      disposed.state.inventory.some((lot) => lot.id === APPLE_LOT.id),
    ).toBe(false);
  });

  test('elevator settlement refuses a pledged hauled lot', async () => {
    const run = await createRun({ seed: 'lien-gate-elevator' });
    const lot = run.state.inventory[0];
    if (lot === undefined) throw new Error('opening inventory missing');
    const atElevator: FarmState = {
      ...run.state,
      inventory: run.state.inventory.map((candidate) =>
        candidate.id === lot.id
          ? { ...candidate, storageStructureId: 'elevator' }
          : candidate,
      ),
    };
    const pledged = withLien(atElevator, lot.id);
    const status = lienSaleStatusForLot(pledged, lot.id);
    const blocked = settleElevator.invoke(
      pledged,
      { lotId: lot.id },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(blocked.code).toBe(status.code);
    expect(blocked.data as Record<string, unknown>).toMatchObject({
      lotId: lot.id,
      enablingTool: status.enablingTool,
    });

    const released = withLien(atElevator, lot.id, {
      payoff: true,
      release: true,
    });
    const settled = settleElevator.invoke(
      released,
      { lotId: lot.id },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(settled.code).not.toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});
