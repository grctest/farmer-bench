/** Entity-readiness regressions for the apple perennial block (FY-APP-01..03). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { structuresWearNight } from '../../../src/farmbench/engine/finance/structure-wear-night.ts';
import { plantIntercrop } from '../../../src/farmbench/engine/intercropping.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  blockStructureId,
  establishBlock,
  harvestBlock,
  removeBlock,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'apple-orchard-readiness';

function funded(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(state.ledger, state.clock, 'Test capital', [
    { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
    {
      accountId: 'owner_equity',
      direction: 'credit',
      amountCents: 100_000_000,
    },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function appleBlock(): FarmState {
  const state = funded();
  const established = establishBlock(
    state,
    FIELD,
    'apple',
    'open_center',
    state.clock,
    1,
  );
  if (!established.ok) throw new TypeError('establish failed');
  return established.state;
}

async function sessionWithState(state: FarmState, seed: string) {
  const run = await createRun({ seed });
  const session = createSession(run);
  session.run = { ...session.run, state };
  return session;
}

describe('FY-APP-01: block structure NAV is undepreciated', () => {
  test('monthly structure wear skips PERENNIAL structures and NAV keeps the full establishment cost', () => {
    const base = funded();
    const before = computeNav(base);
    const established = establishBlock(
      base,
      FIELD,
      'apple',
      'open_center',
      base.clock,
      1,
    );
    if (!established.ok) throw new TypeError('establish failed');
    const state = established.state;
    const structureId = blockStructureId(FIELD);
    const structure = state.structures.find((s) => s.id === structureId);
    expect(structure?.condition).toBe(100);
    expect(structure?.resaleValueCents).toBe(1_800_000);

    const afterEstablish = computeNav(state);
    expect(afterEstablish.structures - before.structures).toBe(1_800_000);

    let worn = state;
    // Twelve 30-day Nights across one 365-day year.
    for (let month = 1; month <= 12; month++) {
      const day = month * 30;
      worn = structuresWearNight(worn, {
        clock: { ...worn.clock, yearIndex: 0, day, phase: 'night' },
        seed: SEED,
      });
    }

    const wornStructure = worn.structures.find((s) => s.id === structureId);
    expect(wornStructure?.condition).toBe(100);
    expect(wornStructure?.resaleValueCents).toBe(1_800_000);
    expect(
      (wornStructure as { fullResaleValueCents?: number } | undefined)
        ?.fullResaleValueCents,
    ).toBeUndefined();

    const after = computeNav(worn);
    expect(after.structures).toBe(afterEstablish.structures);
  });

  test('removeBlock credits the carried structure resale exactly once and leaves no block structure', () => {
    const state = appleBlock();
    const structureId = blockStructureId(FIELD);
    // Remove in the crop year after establishment so the same-year removal
    // charge does not apply and the full carried resale is credited.
    const clock = { ...state.clock, yearIndex: 1, day: 360 };
    const cashBefore = state.finance.cashCents;
    const removed = removeBlock(state, FIELD, clock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('remove failed');
    expect(removed.data['salvageValueCents']).toBe(1_800_000);
    expect(removed.state.structures.some((s) => s.id === structureId)).toBe(
      false,
    );
    expect(removed.state.finance.cashCents - cashBefore).toBe(1_800_000);

    const removedCash = removed.state.finance.cashCents;
    const again = removeBlock(removed.state, FIELD, clock);
    expect(again.ok).toBe(false);
    if (again.ok) throw new TypeError('second removal should fail');
    expect(again.code).toBe('NO_PERENNIAL_BLOCK');
    expect(removed.state.finance.cashCents).toBe(removedCash);
  });
});

describe('FY-APP-02: block and intercrop occupancy are mutually exclusive', () => {
  test('establish_perennial_block refuses an active companion crop', () => {
    const state = funded();
    const planted = plantIntercrop(state, FIELD, 'clover', state.clock);
    expect(planted.ok).toBe(true);
    if (!planted.ok) throw new TypeError('intercrop planting failed');
    const structuresBefore = planted.state.structures.length;
    const cashBefore = planted.state.finance.cashCents;
    const result = establishBlock(
      planted.state,
      FIELD,
      'apple',
      'open_center',
      planted.state.clock,
    );
    expect(result.ok).toBe(false);
    if (result.ok) throw new TypeError('establish should fail');
    expect(result.code).toBe('FIELD_OCCUPIED');
    expect(planted.state.structures.length).toBe(structuresBefore);
    expect(planted.state.finance.cashCents).toBe(cashBefore);
  });

  test('plant_intercrop refuses a field carrying a perennial block', () => {
    const state = appleBlock();
    const result = plantIntercrop(state, FIELD, 'clover', state.clock);
    expect(result.ok).toBe(false);
    if (result.ok) throw new TypeError('intercrop should fail');
    expect(result.code).toBe('FIELD_OCCUPIED');
    expect(result.enablingTool).toBe('remove_perennial_block');
    expect(
      state.fields.find((field) => field.id === FIELD)?.intercrop,
    ).toBeUndefined();
  });
});

describe('FY-APP-03: required economic arguments are enforced at the boundary', () => {
  test('sell_perennial_fruit requires a lot id', async () => {
    const session = await sessionWithState(appleBlock(), 'apple-sell-required');
    const rejected = await invokeTool(session, 'sell_perennial_fruit', {});
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });

  test('record_block_yield requires a yield score', async () => {
    const session = await sessionWithState(
      appleBlock(),
      'apple-yield-required',
    );
    const rejected = await invokeTool(session, 'record_block_yield', {
      fieldId: FIELD,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });

  test('sell_perennial_fruit settles a harvested lot once', async () => {
    const established = appleBlock();
    const bearingClock = { ...established.clock, yearIndex: 4, day: 200 };
    const harvested = harvestBlock(established, FIELD, bearingClock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const lotId = harvested.data['lotId'] as string;
    const lot = harvested.state.inventory.find((entry) => entry.id === lotId);
    if (lot === undefined) throw new TypeError('missing fruit lot');
    const priced: FarmState = {
      ...harvested.state,
      market: {
        ...harvested.state.market,
        pricesCents: {
          ...(harvested.state.market?.pricesCents ?? {}),
          apple: Math.ceil(lot.valueCents / lot.quantity),
        },
      },
    };
    const session = await sessionWithState(priced, 'apple-sell-positive');
    const beforeCash = priced.finance.cashCents;
    const sold = await invokeTool(session, 'sell_perennial_fruit', { lotId });
    expect(sold.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(
      beforeCash + lot.valueCents,
    );
    expect(
      session.run.state.inventory.some((entry) => entry.id === lotId),
    ).toBe(false);
  });

  test('record_block_yield records one bounded advisory observation', async () => {
    const session = await sessionWithState(
      appleBlock(),
      'apple-yield-positive',
    );
    const recorded = await invokeTool(session, 'record_block_yield', {
      fieldId: FIELD,
      yieldScore: 0.9,
    });
    expect(recorded.code).toBe('OK');
    const block = session.run.state.fields.find(
      (field) => field.id === FIELD,
    )?.perennialBlock;
    expect(block?.yieldHistory).toHaveLength(1);
    expect(block?.yieldHistory[0]?.score).toBe(0.9);
    expect(block?.yieldHistory[0]?.advisory).toBe(true);
  });

  test('the provider-visible schemas advertise the required alternatives', () => {
    const sellTool = findTool('sell_perennial_fruit');
    const yieldTool = findTool('record_block_yield');
    expect(sellTool).toBeDefined();
    expect(yieldTool).toBeDefined();
    const sellSchema = sellTool?.inputSchema as Record<string, unknown>;
    const yieldSchema = yieldTool?.inputSchema as Record<string, unknown>;
    expect(JSON.stringify(sellSchema)).toContain('lotId');
    expect(JSON.stringify(sellSchema)).toContain('lot_id');
    expect(JSON.stringify(yieldSchema)).toContain('yieldScore');
    expect(JSON.stringify(sellSchema)).toContain('allOf');
    expect(JSON.stringify(yieldSchema)).toContain('allOf');
  });
});
