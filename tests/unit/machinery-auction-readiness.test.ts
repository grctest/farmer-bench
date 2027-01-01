/** 49-machinery-auction-farmer sales-readiness regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { energyWeatherSeedForState } from '../../src/farmbench/engine/diversified-enterprises.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { machineryAuctionQuoteFor } from '../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = '1',
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function startingState(): FarmState {
  return buildStartingState(catalog);
}

describe('49-machinery-auction-farmer readiness', () => {
  test('get_observation surfaces a live listing and the authority estimate', () => {
    const state = startingState();
    const listed = invoke('list_machine_auction', state, {
      machineId: 'planter_8row',
      reservePriceCents: 900_000,
    });
    const seed = energyWeatherSeedForState(listed.state);
    const obs = buildObservation(listed.state, { catalog, seed });
    const row = obs.sales?.machineAuctions?.[0];
    expect(row).toMatchObject({
      listingId: 'MA-planter_8row-0',
      machineId: 'planter_8row',
      status: 'open',
      reserveCents: 900_000,
      reserveMet: false,
      enablingTool: 'settle_machine_auction',
    });
    const quote = dataOf(
      invoke(
        'get_auction_quote',
        listed.state,
        { machineId: 'planter_8row' },
        seed,
      ),
    );
    expect(row?.grossEstimateCents).toBe(quote.grossCents as number);
    const status = dataOf(
      invoke('get_machinery_status', listed.state, {}, seed),
    );
    const rowStatus = (
      status.machines as {
        machineId: string;
        auction?: Record<string, unknown>;
      }[]
    ).find((machine) => machine.machineId === 'planter_8row');
    expect(rowStatus?.auction?.hammerEstimateCents).toBe(
      quote.grossCents as number,
    );
  });

  test('same-day relist draws fresh and relistCostCents tracks the listing', () => {
    const listedResult = invoke('list_machine_auction', startingState(), {
      machineId: 'planter_8row',
      reservePriceCents: 900_000,
    });
    const listingId = (dataOf(listedResult).listing as { id: string }).id;
    const failedResult = invoke('settle_machine_auction', listedResult.state, {
      listingId,
    });
    const failed = dataOf(failedResult);
    const obsFailed = buildObservation(failedResult.state, {
      catalog,
      seed: '1',
    });
    expect(obsFailed.sales?.machineAuctions?.[0]?.relistCostCents).toBe(7_500);
    const relist = invoke('relist_machine_auction', failedResult.state, {
      listingId,
      reservePriceCents: 0,
    });
    expect(dataOf(relist).relistCount).toBe(1);
    const sold = dataOf(
      invoke('settle_machine_auction', relist.state, { listingId }),
    );
    expect(sold.grossCents).not.toBe(failed.grossCents);
  });

  test('opening-fleet disposal credits equipment against the machine basis', () => {
    const listedResult = invoke('list_machine_auction', startingState(), {
      machineId: 'planter_8row',
      reservePriceCents: 0,
    });
    const listingId = (dataOf(listedResult).listing as { id: string }).id;
    const sold = invoke('settle_machine_auction', listedResult.state, {
      listingId,
    });
    const soldData = dataOf(sold);
    expect(soldData.gainCents).toBe(0);
    expect(soldData.lossCents as number).toBeGreaterThan(0);
    expect(accountBalanceCents(sold.state.ledger, 'equipment')).toBeLessThan(0);
  });

  test('an undelivered machine cannot be listed until its delivery day', () => {
    const state = startingState();
    const bought = invoke('buy_machine', state, {
      equipmentId: 'subsoiler',
    });
    const machineId = dataOf(bought).machineId as string;
    const early = invoke('list_machine_auction', bought.state, {
      machineId,
    });
    expect(early.code).toBe('MACHINE_NOT_DELIVERED');
    expect(dataOf(early).enablingTool).toBe('cancel_machine_order');
    const deliveredState: FarmState = {
      ...bought.state,
      clock: { ...bought.state.clock, day: 8, phase: 'morning' },
    };
    const delivered = invoke('list_machine_auction', deliveredState, {
      machineId,
    });
    expect(delivered.code).toBe('OK');
  });

  test('opening-fleet acquisition stamps make calendar age move the hammer', () => {
    const state = startingState();
    const machine = state.machinery.machines.find(
      (row) => row.machineId === 'utility_tractor_75',
    );
    if (machine === undefined) throw new Error('missing opening machine');
    expect(machine.acquisitionYearIndex).toBeTypeOf('number');
    expect(machine.acquisitionDay).toBe(1);
    const year0 = machineryAuctionQuoteFor(state, machine, '1');
    const year4 = machineryAuctionQuoteFor(
      { ...state, clock: { ...state.clock, yearIndex: 4 } },
      machine,
      '1',
    );
    expect(year4.agingPct).toBeGreaterThan(year0.agingPct);
    expect(year4.grossCents).toBeLessThan(year0.grossCents);
  });

  test('auction schemas are narrow and list echoes a forged price', () => {
    const state = startingState();
    const listed = invoke('list_machine_auction', state, {
      machineId: 'planter_8row',
      reservePriceCents: 0,
      priceCents: 999_999_999,
    });
    expect(listed.code).toBe('OK');
    expect(dataOf(listed).ignoredArgs).toContain('priceCents');
    const settleProps = Object.keys(
      (
        findTool('settle_machine_auction')?.inputSchema as Record<
          string,
          unknown
        >
      )?.properties as Record<string, unknown>,
    );
    expect(settleProps).toContain('listingId');
    expect(settleProps).not.toContain('commissionBps');
    const quoteProps = Object.keys(
      (findTool('get_auction_quote')?.inputSchema as Record<string, unknown>)
        ?.properties as Record<string, unknown>,
    );
    expect(quoteProps).toContain('machineId');
    expect(quoteProps.length).toBeLessThanOrEqual(10);
  });
});
