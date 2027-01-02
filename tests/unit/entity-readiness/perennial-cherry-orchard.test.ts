/** Entity-readiness regressions for the cherry perennial block (CH-02..CH-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { structuresWearNight } from '../../../src/farmbench/engine/finance/structure-wear-night.ts';
import { plantIntercrop } from '../../../src/farmbench/engine/intercropping.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  blockDiseasePressureDeltaForWeather,
  blockStructureId,
  diseasePressureStampedField,
  disposePerennialFruitLot,
  establishBlock,
  harvestBlock,
  perennialBlockAlerts,
  perennialBlockFactor,
  pruneBlock,
  recordBlockDiseasePressure,
  recordBlockWinterInjury,
  recordBlockYield,
  removeBlock,
  skippedYearMarkedField,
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
const SEED = 'cherry-orchard-readiness';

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

function cherryBlock(
  acres = 1,
  trainingSystem: 'open_center' | 'pergola' = 'open_center',
): FarmState {
  const state = funded();
  const established = establishBlock(
    state,
    FIELD,
    'cherry',
    trainingSystem,
    state.clock,
    acres,
  );
  if (!established.ok) throw new TypeError('establish failed');
  return established.state;
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

async function sessionWithState(state: FarmState, seed: string) {
  const run = await createRun({ seed });
  const session = createSession(run);
  session.run = { ...session.run, state };
  return session;
}

describe('CH-02: cherry establishment is reachable on the shipped opening via a partial block', () => {
  test('a 4-acre block establishes on the standard opening and refuses oversized areas', () => {
    const standard = buildStartingState(catalog);
    const cashBefore = standard.finance.cashCents;
    const ok = establishBlock(
      standard,
      FIELD,
      'cherry',
      'open_center',
      standard.clock,
      4,
    );
    expect(ok.ok).toBe(true);
    if (!ok.ok) throw new TypeError('establish failed');
    expect(cashBefore - ok.state.finance.cashCents).toBe(8_000_000);
    expect(
      ok.state.structures.some((s) => s.id === blockStructureId(FIELD)),
    ).toBe(true);

    const oversized = establishBlock(
      standard,
      FIELD,
      'cherry',
      'open_center',
      standard.clock,
      41,
    );
    expect(oversized.ok).toBe(false);
    if (oversized.ok) throw new TypeError('oversized should fail');
    expect(oversized.code).toBe('VALIDATION_ERROR');
    expect(standard.finance.cashCents).toBe(cashBefore);

    const wholeField = establishBlock(
      standard,
      FIELD,
      'cherry',
      'open_center',
      standard.clock,
    );
    expect(wholeField.ok).toBe(false);
    if (wholeField.ok) throw new TypeError('whole field should fail');
    expect(wholeField.code).toBe('INSUFFICIENT_FUNDS');
  });

  test('the establish tool advertises acres and reports VALIDATION_ERROR with detail', async () => {
    const tool = findTool('establish_perennial_block');
    if (tool === undefined) throw new TypeError('missing establish tool');
    const properties = (tool.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'acres')).toBe(true);
    const session = await sessionWithState(
      buildStartingState(catalog),
      'cherry-acres',
    );
    const rejected = await invokeTool(session, 'establish_perennial_block', {
      fieldId: FIELD,
      cropId: 'cherry',
      trainingSystem: 'open_center',
      acres: 41,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect((rejected.data as { maxAcres?: number }).maxAcres).toBe(40);
  });
});

describe('CH-03: skipping the paid thin costs quality and thinning restores it', () => {
  test('unthinned bearing cherry drags the factor; thinned at target is higher', () => {
    const base = cherryBlock();
    const clock = { ...base.clock, yearIndex: 4, day: 120 };
    const unthinned = perennialBlockFactor(fieldOf(base), clock, SEED);
    const thinnedState: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              perennialBlock: {
                ...field.perennialBlock!,
                lastThinYearIndex: 4,
              },
            }
          : field,
      ),
    };
    const thinned = perennialBlockFactor(fieldOf(thinnedState), clock, SEED);
    expect(thinned).toBeGreaterThan(unthinned);
  });
});

describe('CH-04: disease pressure has a live writer and drags the block', () => {
  test('a damp night accrues disease, the factor drops, and the alert fires', () => {
    const base = cherryBlock();
    const nightClock = { ...base.clock, phase: 'night' as const };
    expect(
      blockDiseasePressureDeltaForWeather(
        { precipMm: 12, relativeHumidityPct: 90, wetStreakDays: 2 },
        nightClock,
      ),
    ).toBeGreaterThan(0);
    const stamped = diseasePressureStampedField(
      base,
      fieldOf(base),
      { precipMm: 12, relativeHumidityPct: 90, wetStreakDays: 2 },
      nightClock,
    );
    expect(stamped.perennialBlock?.diseasePressurePct).toBeGreaterThan(0);
    const diseased = recordBlockDiseasePressure(base, FIELD, 20, base.clock);
    const bearingClock = { ...base.clock, yearIndex: 4, day: 280 };
    expect(
      perennialBlockFactor(fieldOf(diseased), bearingClock, SEED),
    ).toBeLessThan(perennialBlockFactor(fieldOf(base), bearingClock, SEED));
    const alert = perennialBlockAlerts(diseased).find(
      (entry) => entry.id === `perennial:disease:${FIELD}`,
    );
    expect(alert?.severity).toBe('medium');
    const heavy = recordBlockDiseasePressure(base, FIELD, 50, base.clock);
    expect(
      perennialBlockAlerts(heavy).find(
        (entry) => entry.id === `perennial:disease:${FIELD}`,
      )?.severity,
    ).toBe('high');
    expect(
      perennialBlockAlerts(base).some((entry) =>
        entry.id.startsWith('perennial:disease:'),
      ),
    ).toBe(false);
  });
});

describe('CH-05: chill hours are consumed by the yield factor', () => {
  test('a warm winter lowers the factor; a fully chilled winter is neutral', () => {
    const base = cherryBlock();
    const bearingClock = { ...base.clock, yearIndex: 4, day: 280 };
    const withChill = (hours: number): FarmState => ({
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              perennialBlock: {
                ...field.perennialBlock!,
                chillSeasonStartYear: 3,
                chillHoursAccumulated: hours,
              },
            }
          : field,
      ),
    });
    const fullChill = perennialBlockFactor(
      fieldOf(withChill(1000)),
      bearingClock,
      SEED,
    );
    const noChill = perennialBlockFactor(
      fieldOf(withChill(100)),
      bearingClock,
      SEED,
    );
    const legacy = perennialBlockFactor(fieldOf(base), bearingClock, SEED);
    expect(noChill).toBeLessThan(fullChill);
    expect(fullChill).toBe(legacy);
  });
});

describe('CH-06: the block structure is carried undepreciated', () => {
  test('monthly structure wear skips PERENNIAL structures and NAV keeps establishment cost', () => {
    const state = cherryBlock(1);
    const structureId = blockStructureId(FIELD);
    const before = computeNav(state);
    let worn = state;
    for (let month = 1; month <= 12; month++) {
      worn = structuresWearNight(worn, {
        clock: { ...worn.clock, yearIndex: 0, day: month * 30, phase: 'night' },
        seed: SEED,
      });
    }
    const structure = worn.structures.find((s) => s.id === structureId);
    expect(structure?.condition).toBe(100);
    expect(structure?.resaleValueCents).toBe(2_000_000);
    expect(computeNav(worn).structures).toBe(before.structures);
  });
});

describe('CH-07: block and intercrop occupancy are mutually exclusive', () => {
  test('establish refuses an active companion; intercrop refuses a block field', () => {
    const base = funded();
    const planted = plantIntercrop(base, FIELD, 'clover', base.clock);
    expect(planted.ok).toBe(true);
    if (!planted.ok) throw new TypeError('intercrop failed');
    const refused = establishBlock(
      planted.state,
      FIELD,
      'cherry',
      'open_center',
      planted.state.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new TypeError('establish should fail');
    expect(refused.code).toBe('FIELD_OCCUPIED');

    const block = cherryBlock();
    const companion = plantIntercrop(block, FIELD, 'clover', block.clock);
    expect(companion.ok).toBe(false);
    if (companion.ok) throw new TypeError('intercrop should fail');
    expect(companion.code).toBe('FIELD_OCCUPIED');
    expect(companion.enablingTool).toBe('remove_perennial_block');
  });
});

describe('CH-08: required economic arguments are enforced at the boundary', () => {
  test('missing lot id and missing yield score are VALIDATION_ERROR', async () => {
    const session = await sessionWithState(cherryBlock(), 'cherry-required');
    const sell = await invokeTool(session, 'sell_perennial_fruit', {});
    expect(sell.code).toBe('VALIDATION_ERROR');
    const record = await invokeTool(session, 'record_block_yield', {
      fieldId: FIELD,
    });
    expect(record.code).toBe('VALIDATION_ERROR');
  });
});

describe('CH-09: advisory observations cannot evict a real harvest record', () => {
  test('4 advisory calls keep the real harvest entry and stay bounded', () => {
    let state = cherryBlock();
    const realClock = { ...state.clock, yearIndex: 1 };
    state = recordBlockYield(state, FIELD, 0.9, realClock);
    for (let year = 2; year <= 5; year++) {
      state = recordBlockYield(
        state,
        FIELD,
        0.5,
        { ...state.clock, yearIndex: year },
        true,
      );
    }
    const history = fieldOf(state).perennialBlock?.yieldHistory ?? [];
    expect(history).toHaveLength(4);
    expect(
      history.some((entry) => entry.year === 1 && entry.advisory !== true),
    ).toBe(true);
  });
});

describe('CH-10: frost injury is cumulative and only prune clears it', () => {
  test('a milder later frost keeps the larger injury; prune resets to zero', () => {
    let state = cherryBlock();
    state = recordBlockWinterInjury(state, FIELD, 75, {
      ...state.clock,
      yearIndex: 0,
    });
    state = recordBlockWinterInjury(state, FIELD, 13, {
      ...state.clock,
      yearIndex: 1,
    });
    expect(fieldOf(state).perennialBlock?.frostInjuryPct).toBe(75);
    const pruned = pruneBlock(state, FIELD, {
      ...state.clock,
      yearIndex: 1,
      day: 360,
    });
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');
    expect(fieldOf(pruned.state).perennialBlock?.frostInjuryPct).toBe(0);
  });
});

describe('CH-11: an unharvested bearing year is marked skipped at the season close', () => {
  test('a Night at day 365 writes a skipped marker without a ledger move', () => {
    const state = cherryBlock();
    const field = fieldOf(state);
    const clock = {
      ...state.clock,
      yearIndex: 4,
      day: 365,
      phase: 'night' as const,
    };
    const marked = skippedYearMarkedField(state, field, clock);
    const history = marked.perennialBlock?.yieldHistory ?? [];
    expect(
      history.some((entry) => entry.year === 4 && entry.skipped === true),
    ).toBe(true);
    const again = skippedYearMarkedField(
      { ...state, fields: [marked] },
      marked,
      clock,
    );
    expect(again.perennialBlock?.yieldHistory).toHaveLength(history.length);
  });
});

describe('CH-12: invariants validate block history and injury', () => {
  test('duplicate years and out-of-range injury are rejected', () => {
    const state = cherryBlock();
    const duplicate: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              perennialBlock: {
                ...field.perennialBlock!,
                yieldHistory: [
                  { year: 1, score: 0.8 },
                  { year: 1, score: 0.7 },
                ],
              },
            }
          : field,
      ),
    };
    expect(() => assertStateInvariants(duplicate)).toThrow();
    const injury: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              perennialBlock: { ...field.perennialBlock!, frostInjuryPct: 140 },
            }
          : field,
      ),
    };
    expect(() => assertStateInvariants(injury)).toThrow();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });
});

describe('CH-13: status realizable value includes the training-system yield factor', () => {
  test('pergola realizable value is 1.15x open center', async () => {
    const openSession = await sessionWithState(
      cherryBlock(1, 'open_center'),
      'cherry-open',
    );
    const pergolaSession = await sessionWithState(
      cherryBlock(1, 'pergola'),
      'cherry-pergola',
    );
    const open = await invokeTool(openSession, 'get_perennial_status', {});
    const pergola = await invokeTool(
      pergolaSession,
      'get_perennial_status',
      {},
    );
    const openBlocks = (
      open.data as { blocks: { realizableValueCents: number }[] }
    ).blocks;
    const pergolaBlocks = (
      pergola.data as { blocks: { realizableValueCents: number }[] }
    ).blocks;
    expect(openBlocks[0]?.realizableValueCents).toBe(900_000);
    expect(pergolaBlocks[0]?.realizableValueCents).toBe(1_035_000);
  });
});

describe('CH-14: window alerts and the frost harvest override', () => {
  test('a prune alert inside an open window reports today as the next opening', () => {
    const state = cherryBlock();
    const day10 = { ...state, clock: { ...state.clock, day: 10 } };
    const alert = perennialBlockAlerts(day10).find((entry) =>
      entry.id.startsWith('perennial:prune:'),
    );
    expect(alert?.nextOpenDay).toBe(10);
  });

  test('a frost-gated cherry harvest requires override and discounts the lot when overridden', async () => {
    const base = cherryBlock(1);
    const coldClock = clockAtTick((4 * 365 + 59) * 4);
    const coldState: FarmState = { ...base, clock: coldClock };
    const refusedSession = await sessionWithState(coldState, 'cherry-cold-208');
    const refused = await invokeTool(
      refusedSession,
      'harvest_perennial_block',
      {
        fieldId: FIELD,
      },
    );
    expect(refused.code).toBe('FROST_BEFORE_COMPLETION');

    const overrideSession = await sessionWithState(
      coldState,
      'cherry-cold-208',
    );
    const overridden = await invokeTool(
      overrideSession,
      'harvest_perennial_block',
      {
        fieldId: FIELD,
        override: true,
      },
    );
    expect(overridden.code).toBe('OK');
    const data = overridden.data as {
      valueCents: number;
      frostQualityRisk?: number;
    };
    expect(data.frostQualityRisk).toBeGreaterThan(0);
  });
});

describe('CH-15: refused-lot disposal honours the lien guard', () => {
  test('disposing a pledged refused lot is refused; an unpledged lot disposes once', () => {
    const base = cherryBlock();
    const lot = {
      id: 'FRUIT-F-001-4',
      productId: 'cherry',
      quantity: 100,
      unit: 'lb',
      valueCents: 9_000,
      grade: 'sample',
    };
    const withLot: FarmState = { ...base, inventory: [lot] };
    const pledged: FarmState = {
      ...withLot,
      programsState: {
        applications: [`collateral_pledge:${lot.id}`],
        funds: {},
      },
    };
    const pledgedResult = disposePerennialFruitLot(
      pledged,
      lot.id,
      pledged.clock,
    );
    expect(pledgedResult.ok).toBe(false);
    if (pledgedResult.ok) throw new TypeError('pledged disposal should fail');
    expect(pledgedResult.code).toBe('SALE_REQUIRES_LIEN_RELEASE');

    const disposed = disposePerennialFruitLot(withLot, lot.id, withLot.clock);
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) throw new TypeError('disposal failed');
    expect(disposed.data.costCents).toBe(2_500);
    expect(disposed.state.inventory.some((entry) => entry.id === lot.id)).toBe(
      false,
    );
    const again = disposePerennialFruitLot(
      disposed.state,
      lot.id,
      withLot.clock,
    );
    expect(again.ok).toBe(false);
  });
});

describe('removal', () => {
  test('removing a cherry block credits the carried resale exactly once', () => {
    const state = cherryBlock(1);
    const cashBefore = state.finance.cashCents;
    // Remove in the crop year after establishment so the same-year removal
    // charge does not apply and the full carried resale is credited.
    const removed = removeBlock(state, FIELD, {
      ...state.clock,
      yearIndex: 1,
      day: 360,
    });
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('remove failed');
    expect(removed.state.finance.cashCents - cashBefore).toBe(2_000_000);
    expect(removeBlock(removed.state, FIELD, state.clock).ok).toBe(false);
  });
});
