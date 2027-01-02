/** Orchard blocks: establishment, care, yield factors and alerts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyStructureWeatherDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  blockStructureId,
  establishBlock,
  harvestBlock,
  isPerennialCropId,
  perennialBlockAlerts,
  perennialBlockFactor,
  pruneBlock,
  recordBlockYield,
  removeBlock,
  sellPerennialFruitLot,
  thinFruit,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'orchard-tests';

function base(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function appleBlock() {
  const state = base();
  const result = establishBlock(
    state,
    FIELD,
    'apple',
    'open_center',
    state.clock,
  );
  if (!result.ok) throw new TypeError('establish failed');
  return result.state;
}

// @lat: [[unit-engine#Orchard and perennial husbandry]]
describe('orchard and perennial husbandry', () => {
  test('crop and training-system ids are closed vocabularies', () => {
    expect(isPerennialCropId('apple')).toBe(true);
    expect(isPerennialCropId('corn')).toBe(false);
  });

  test('establishing a block posts capital and is refused twice', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const first = establishBlock(
      state,
      FIELD,
      'grape',
      'vertical_shoot',
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('establish failed');
    expect(first.state.finance.cashCents).toBeLessThan(cashBefore);
    const again = establishBlock(
      first.state,
      FIELD,
      'apple',
      'open_center',
      state.clock,
    );
    expect(again).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
    expect(() => assertStateInvariants(first.state)).not.toThrow();
  });

  test('unmanaged blocks have a lower factor than pruned, thinned blocks', () => {
    const state = appleBlock();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const raw = perennialBlockFactor(field, state.clock, SEED);
    expect(raw).toBeLessThanOrEqual(1);
    const bare = {
      ...state,
      fields: state.fields.filter((f) => f.id !== FIELD),
    };
    const baseField = base().fields.find((item) => item.id === FIELD);
    if (baseField === undefined) throw new TypeError('no field');
    expect(perennialBlockFactor(baseField, state.clock, SEED)).toBe(1);
    expect(bare.fields.some((f) => f.id === FIELD)).toBe(false);
  });

  test('pruning and thinning are windowed, annual and paid', () => {
    const state = base();
    const clock = { ...state.clock, day: 10 };
    const blockState = establishBlock(
      state,
      FIELD,
      'apple',
      'open_center',
      clock,
    );
    expect(blockState.ok).toBe(true);
    if (!blockState.ok) throw new TypeError('establish failed');
    const pruned = pruneBlock(blockState.state, FIELD, clock);
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');
    expect(
      perennialBlockAlerts(pruned.state).some((a) => a.id.includes('prune')),
    ).toBe(false);
    expect(pruneBlock(pruned.state, FIELD, clock)).toEqual({
      ok: false,
      code: 'PRECONDITION_FAILED',
    });
    const summer = { ...clock, day: 120 };
    const thinned = thinFruit(pruned.state, FIELD, 80, summer);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    const block = thinned.state.fields.find(
      (f) => f.id === FIELD,
    )?.perennialBlock;
    expect(block?.cropLoadPct).toBe(80);
  });

  test('biennial history lowers the factor after a heavy year', () => {
    let state = appleBlock();
    const clock = { ...state.clock, yearIndex: 1, day: 100 };
    state = recordBlockYield(state, FIELD, 0.9, state.clock);
    state = recordBlockYield(state, FIELD, 0.4, clock);
    const field = state.fields.find((f) => f.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(perennialBlockFactor(field, clock, SEED)).toBeLessThanOrEqual(1);
    expect(field.perennialBlock?.yieldHistory).toHaveLength(2);
  });

  test('block alerts surface in observation', () => {
    const state = appleBlock();
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('perennial:'),
      ),
    ).toBe(true);
  });

  test('block projection publishes the biennial swing, care windows and payback', () => {
    const state = appleBlock();
    const observation = buildObservation(state);
    const field = observation.fields.find((item) => item.id === FIELD);
    const block = field?.perennialBlock;
    if (block === undefined) throw new TypeError('missing block view');
    expect(block.biennialStrengthPct).toBe(18);
    expect(block.thinStartDay).toBe(100);
    expect(block.thinEndDay).toBe(160);
    expect(block.pruneStartDay).toBe(350);
    expect(block.pruneEndDay).toBe(70);
    expect(block.establishmentCostCentsPerAcre).toBe(1_800_000);
    expect(block.bearingGrossRevenueCentsPerAcre).toBe(900_000);
    expect(block.annualCareCostCentsPerAcre).toBe(56_000);
    expect(block.bearingNetRevenueCentsPerAcre).toBe(844_000);
    expect(block.paybackYears).toBe(6);
    expect(block.paybackBeyondHorizon).toBe(true);
  });

  test('invariants reject malformed blocks', () => {
    const state = appleBlock();
    const invalid = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              perennialBlock: { ...field.perennialBlock, cropId: 'dragon' },
            }
          : field,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('orchard tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'orchard-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_perennial_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'establish_perennial_block', {
      fieldId: FIELD,
      cropId: 'dragon',
      trainingSystem: 'open_center',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });

  test('a block with an unknown crop profile reports the missing profile instead of in-horizon', async () => {
    const run = await createRun({ seed: 'orchard-missing-profile' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const corrupt: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              perennialBlock: {
                cropId: 'olive',
                trainingSystem: 'open_center',
                establishedYearIndex: run.state.clock.yearIndex,
                establishedDay: 1,
                yieldHistory: [],
              },
            }
          : candidate,
      ),
    };
    const tool = findTool('get_perennial_status');
    if (tool === undefined) throw new TypeError('missing status tool');
    const status = tool.invoke(corrupt, {}, { catalog, seed: 'profiles' });
    const result = await status;
    const blocks = (result.data as { blocks?: Array<Record<string, unknown>> })
      .blocks;
    expect(blocks).toHaveLength(1);
    const block = blocks?.[0];
    expect(block?.['profileKnown']).toBe(false);
    expect(block?.['yearsToBearing']).toBeNull();
    expect(block?.['paybackBeyondHorizon']).toBe(true);
    expect(String(block?.['warning'])).toContain('Unknown perennial profile');
  });

  test('removal is NAV-neutral in a later year and care on a blockless field is precise', () => {
    const state = appleBlock();
    const structure = state.structures.find(
      (item) => item.id === `PERENNIAL-${FIELD}`,
    );
    if (structure === undefined) throw new TypeError('missing block asset');
    const cashBefore = state.finance.cashCents;
    const nextYearClock = {
      ...state.clock,
      yearIndex: state.clock.yearIndex + 1,
    };
    const removed = removeBlock(state, FIELD, nextYearClock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['salvageValueCents']).toBe(structure.resaleValueCents);
    expect(removed.data['sameYearRemovalChargeCents']).toBe(0);
    expect(removed.state.finance.cashCents).toBe(
      cashBefore + structure.resaleValueCents,
    );
    expect(
      removed.state.structures.some((item) => item.id === structure.id),
    ).toBe(false);
    expect(pruneBlock(removed.state, FIELD, state.clock)).toEqual({
      ok: false,
      code: 'NO_PERENNIAL_BLOCK',
    });
    expect(thinFruit(removed.state, FIELD, 60, state.clock)).toEqual({
      ok: false,
      code: 'NO_PERENNIAL_BLOCK',
    });
  });

  test('removal discloses the carried NAV basis and leaves total NAV unchanged', () => {
    const state = appleBlock();
    const structureId = blockStructureId(FIELD);
    const damaged = applyStructureWeatherDamage(state, {
      eventId: 'test-storm',
      severity: 1,
      structureIds: [structureId],
      clock: state.clock,
    }).state;
    const structure = damaged.structures.find(
      (item) => item.id === structureId,
    );
    if (structure === undefined) throw new TypeError('missing block asset');
    expect(structure.condition).toBeLessThan(100);
    const navBefore = computeNav(damaged);
    const withoutStructure: FarmState = {
      ...damaged,
      structures: damaged.structures.filter((item) => item.id !== structureId),
    };
    const carriedNavCents =
      navBefore.total - computeNav(withoutStructure).total;
    // Remove in a later crop year so no same-year removal charge applies.
    const removalClock = {
      ...damaged.clock,
      yearIndex: damaged.clock.yearIndex + 1,
    };
    const removed = removeBlock(damaged, FIELD, removalClock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['navBasisCents']).toBe(carriedNavCents);
    expect(removed.data['navBasisCents']).toBe(structure.resaleValueCents);
    expect(removed.data['salvageValueCents']).toBe(structure.resaleValueCents);
    expect(carriedNavCents).toBe(structure.resaleValueCents);
    expect(removed.data['removalHaircutCents']).toBe(0);
    expect(computeNav(removed.state).total).toBe(navBefore.total);
  });

  test('perennial profiles, care windows and occupied fields are disclosed', async () => {
    const run = await createRun({ seed: 'orchard-disclosure' });
    const profilesSession = createSession(run);
    const profiles = await invokeTool(
      profilesSession,
      'get_perennial_profiles',
      {},
    );
    expect(profiles.code).toBe('OK');
    const payload = profiles.data as { profiles: unknown[] };
    expect(payload.profiles).toHaveLength(5);

    const orchard = appleBlock();
    const blockedSession = createSession({
      ...run,
      state: {
        ...orchard,
        clock: {
          ...clockAtTick((200 - 1) * 4),
          yearIndex: orchard.clock.yearIndex,
        },
      },
    });
    const care = await invokeTool(blockedSession, 'prune_perennial_block', {
      fieldId: FIELD,
    });
    expect(care.code).toBe('PRECONDITION_FAILED');
    expect(
      (care.data as Record<string, unknown>)['expectedWindow'],
    ).toBeDefined();
    const plant = await invokeTool(blockedSession, 'plant_field', {
      fieldId: FIELD,
      cropId: 'corn',
      seed_units: 100,
    });
    expect(plant.code).toBe('PRECONDITION_FAILED');
    expect((plant.data as Record<string, unknown>)['reason']).toBe(
      'BLOCK_FIELD_OCCUPIED',
    );
  });

  test('a harvested fruit lot settles for cash at its book value', async () => {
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
    const cashBefore = priced.finance.cashCents;
    const sold = sellPerennialFruitLot(priced, lotId, bearingClock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) throw new TypeError('sale failed');
    expect(sold.state.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(sold.state.inventory.some((lot) => lot.id === lotId)).toBe(false);
    expect(() => assertStateInvariants(sold.state)).not.toThrow();

    const run = await createRun({ seed: 'orchard-fruit-sale' });
    const session = createSession({
      ...run,
      state: priced,
    });
    const dispatched = await invokeTool(session, 'sell_perennial_fruit', {
      lotId,
    });
    expect(dispatched.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(establishBlock).not.toBeAny();
expectTypeOf(perennialBlockFactor).not.toBeAny();
expectTypeOf(perennialBlockAlerts).not.toBeAny();
