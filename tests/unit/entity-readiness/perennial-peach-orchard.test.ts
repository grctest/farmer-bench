/** Entity-readiness regressions for the peach perennial block (F-01..F-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyStructureWeatherDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  blockStructureId,
  disposePerennialFruitLot,
  establishBlock,
  harvestBlock,
  perennialBlockView,
  removeBlock,
  SAME_YEAR_REMOVAL_CHARGE_PCT,
  sellPerennialFruitLot,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'peach-orchard-readiness';
const PEACH_ACRE_COST_CENTS = 1_500_000;
const OPENING_FIELD_ACRES = 40;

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

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function peachBlock(acres = 10): FarmState {
  const state = funded();
  const established = establishBlock(
    state,
    FIELD,
    'peach',
    'open_center',
    state.clock,
    acres,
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

/** A year-3 peach block in the bearing year with the given care regime. */
function bearingPeachBlock(care: 'sample' | 'sound'): FarmState {
  const base = peachBlock(10);
  const clock = { ...base.clock, yearIndex: 2, day: 200 };
  return {
    ...base,
    clock,
    fields: base.fields.map((field) =>
      field.id === FIELD && field.perennialBlock !== undefined
        ? {
            ...field,
            perennialBlock:
              care === 'sample'
                ? {
                    ...field.perennialBlock,
                    cropLoadPct: 100,
                    frostInjuryPct: 30,
                  }
                : {
                    ...field.perennialBlock,
                    cropLoadPct: 60,
                    lastPruneSeasonStartYear: 1,
                    lastThinYearIndex: 2,
                  },
          }
        : field,
    ),
  };
}

describe('F-01: establishment refusal discloses the shortfall; partial blocks are reachable', () => {
  test('the standard opening refuses a 40-acre peach block with the shortfall envelope', () => {
    const standard = buildStartingState(catalog);
    const cashBefore = standard.finance.cashCents;
    const requiredCents = OPENING_FIELD_ACRES * PEACH_ACRE_COST_CENTS;
    const refused = establishBlock(
      standard,
      FIELD,
      'peach',
      'open_center',
      standard.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok)
      throw new TypeError('opening must not fund a 40-acre block');
    expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect(refused.data?.['requiredCents']).toBe(requiredCents);
    expect(refused.data?.['availableCents']).toBe(cashBefore);
    expect(refused.data?.['shortfallCents']).toBe(requiredCents - cashBefore);
    expect(refused.data?.['enablingTool']).toBe('request_credit');
    expect(refused.data?.['enablingTools']).toContain('borrow_operating_line');
    // No mutation: still the same field, cash and no structure.
    expect(standard.finance.cashCents).toBe(cashBefore);
    expect(fieldOf(standard).perennialBlock).toBeUndefined();
    expect(
      standard.structures.some((s) => s.id === blockStructureId(FIELD)),
    ).toBe(false);
  });

  test('the establish tool forwards the shortfall envelope to the caller', async () => {
    const session = await sessionWithState(
      buildStartingState(catalog),
      'peach-shortfall',
    );
    const refused = await invokeTool(session, 'establish_perennial_block', {
      fieldId: FIELD,
      cropId: 'peach',
      trainingSystem: 'open_center',
    });
    // The tool boundary canonicalises the engine code to INSUFFICIENT_CASH.
    expect(refused.code).toBe('INSUFFICIENT_CASH');
    expect(refused.data?.['requiredCents']).toBe(60_000_000);
    expect(refused.data?.['availableCents']).toBe(10_000_000);
    expect(refused.data?.['shortfallCents']).toBe(50_000_000);
    expect(refused.data?.['enablingTool']).toBe('request_credit');
  });

  test('a partial peach block establishes on the shipped opening and posts once', () => {
    const standard = buildStartingState(catalog);
    const cashBefore = standard.finance.cashCents;
    const established = establishBlock(
      standard,
      FIELD,
      'peach',
      'open_center',
      standard.clock,
      6,
    );
    expect(established.ok).toBe(true);
    if (!established.ok) throw new TypeError('partial establish failed');
    expect(cashBefore - established.state.finance.cashCents).toBe(9_000_000);
    expect(
      established.state.structures.some(
        (s) => s.id === blockStructureId(FIELD),
      ),
    ).toBe(true);
  });

  test('a funded state establishes the 40-acre peach block with one ledger post', () => {
    const state = funded();
    const cashBefore = state.finance.cashCents;
    const established = establishBlock(
      state,
      FIELD,
      'peach',
      'open_center',
      state.clock,
    );
    expect(established.ok).toBe(true);
    if (!established.ok) throw new TypeError('establish failed');
    expect(cashBefore - established.state.finance.cashCents).toBe(
      OPENING_FIELD_ACRES * PEACH_ACRE_COST_CENTS,
    );
    expect(fieldOf(established.state).perennialBlock?.cropId).toBe('peach');
    expect(established.state.ledger.postings).toHaveLength(
      state.ledger.postings.length + 1,
    );
  });
});

describe('F-02: a refused sample-grade fruit lot cannot be re-graded into a sale', () => {
  test('a sample peach lot stays refused after process_harvest_lot and only paid disposal clears it', () => {
    const state = bearingPeachBlock('sample');
    const harvested = harvestBlock(state, FIELD, state.clock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    expect(harvested.data['grade']).toBe('sample');
    const lotId = harvested.data['lotId'] as string;

    const soldBefore = sellPerennialFruitLot(
      harvested.state,
      lotId,
      state.clock,
    );
    expect(soldBefore.ok).toBe(false);
    if (!soldBefore.ok) expect(soldBefore.code).toBe('QUALITY_REFUSED');

    const line = buildPostharvestLine(
      harvested.state,
      'wash_pack',
      state.clock,
    );
    expect(line.ok).toBe(true);
    if (!line.ok) throw new TypeError('line build failed');
    const lineId = line.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing line id');
    const processed = processHarvestLot(line.state, lotId, lineId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const gradedId = `${lotId}-GRADED`;
    const graded = processed.state.inventory.find(
      (entry) => entry.id === gradedId,
    );
    expect(graded?.grade).not.toBe('sample');
    expect(graded?.preProcessingGrade).toBe('sample');

    const soldAfter = sellPerennialFruitLot(
      processed.state,
      gradedId,
      state.clock,
    );
    expect(soldAfter.ok).toBe(false);
    if (!soldAfter.ok) expect(soldAfter.code).toBe('QUALITY_REFUSED');

    const cashBeforeDisposal = processed.state.finance.cashCents;
    const disposed = disposePerennialFruitLot(
      processed.state,
      gradedId,
      state.clock,
    );
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) throw new TypeError('disposal failed');
    expect(
      disposed.state.inventory.some((entry) => entry.id === gradedId),
    ).toBe(false);
    expect(cashBeforeDisposal - disposed.state.finance.cashCents).toBe(2_500);
  });

  test('a sound US No. 1 peach lot still settles through the same line', () => {
    const state = bearingPeachBlock('sound');
    const harvested = harvestBlock(state, FIELD, state.clock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    expect(harvested.data['grade']).toBe('US No. 1');
    const lotId = harvested.data['lotId'] as string;

    const line = buildPostharvestLine(
      harvested.state,
      'wash_pack',
      state.clock,
    );
    expect(line.ok).toBe(true);
    if (!line.ok) throw new TypeError('line build failed');
    const lineId = line.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new TypeError('missing line id');
    const processed = processHarvestLot(line.state, lotId, lineId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const gradedId = `${lotId}-GRADED`;
    const sold = sellPerennialFruitLot(processed.state, gradedId, state.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) throw new TypeError('sound lot should sell');
    expect(sold.data.grade).toBe('A');
  });
});

describe('F-03: payback includes the juvenile years and annual care cost', () => {
  test('a new peach block prices payback at 5 crop years and discloses the care basis', () => {
    const state = peachBlock(10);
    const view = perennialBlockView(state, fieldOf(state));
    if (view === undefined) throw new TypeError('missing block view');
    expect(view.yearsToBearing).toBe(2);
    expect(view.establishmentCostCentsPerAcre).toBe(1_500_000);
    expect(view.bearingGrossRevenueCentsPerAcre).toBe(750_000);
    expect(view.annualCareCostCentsPerAcre).toBe(52_000);
    expect(view.bearingNetRevenueCentsPerAcre).toBe(698_000);
    // 2 juvenile years + ceil(1_500_000 / 698_000) = 5 crop years.
    expect(view.paybackYears).toBe(5);
    expect(view.paybackBeyondHorizon).toBe(true);
  });
});

describe('F-04: a same-year establish then remove is not a full refund', () => {
  test('same-year removal withholds the non-refundable removal charge', () => {
    const state = peachBlock(10);
    const structure = state.structures.find(
      (s) => s.id === blockStructureId(FIELD),
    );
    if (structure === undefined) throw new TypeError('missing block structure');
    const cashBefore = state.finance.cashCents;
    const removed = removeBlock(state, FIELD, state.clock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    const expectedCharge = Math.round(
      (structure.resaleValueCents * SAME_YEAR_REMOVAL_CHARGE_PCT) / 100,
    );
    expect(expectedCharge).toBeGreaterThan(0);
    expect(removed.data['sameYearRemovalChargeCents']).toBe(expectedCharge);
    expect(removed.data['salvageValueCents']).toBe(
      structure.resaleValueCents - expectedCharge,
    );
    expect(removed.state.finance.cashCents).toBe(
      cashBefore + structure.resaleValueCents - expectedCharge,
    );
    expect(
      removed.state.structures.some((s) => s.id === blockStructureId(FIELD)),
    ).toBe(false);
    expect(fieldOf(removed.state).perennialBlock).toBeUndefined();
    // The removal year cannot be replanted.
    const replant = establishBlock(
      removed.state,
      FIELD,
      'peach',
      'open_center',
      state.clock,
      10,
    );
    expect(replant.ok).toBe(false);
    if (!replant.ok) expect(replant.code).toBe('PRECONDITION_FAILED');
  });

  test('a later-year removal still returns the full carried salvage', () => {
    const state = peachBlock(10);
    const structure = state.structures.find(
      (s) => s.id === blockStructureId(FIELD),
    );
    if (structure === undefined) throw new TypeError('missing block structure');
    const laterClock = {
      ...state.clock,
      yearIndex: state.clock.yearIndex + 1,
    };
    const removed = removeBlock(state, FIELD, laterClock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['sameYearRemovalChargeCents']).toBe(0);
    expect(removed.data['salvageValueCents']).toBe(structure.resaleValueCents);
  });
});

describe('F-05: the removal preview quotes the net carried NAV basis', () => {
  test('a storm-damaged block reports navBasis equal to the carried NAV, not the full basis', () => {
    const state = peachBlock(10);
    const structureId = blockStructureId(FIELD);
    const damaged = applyStructureWeatherDamage(state, {
      eventId: 'peach-storm',
      severity: 1,
      structureIds: [structureId],
      clock: state.clock,
    }).state;
    const structure = damaged.structures.find((s) => s.id === structureId);
    if (structure === undefined) throw new TypeError('missing block structure');
    expect(structure.condition).toBeLessThan(100);
    // Preview in a later year so no same-year charge masks the NAV basis.
    const laterClock = {
      ...damaged.clock,
      yearIndex: damaged.clock.yearIndex + 1,
    };
    const laterState = { ...damaged, clock: laterClock };
    const view = perennialBlockView(laterState, fieldOf(laterState));
    expect(view?.removal?.navBasisCents).toBe(structure.resaleValueCents);
    expect(view?.removal?.salvageValueCents).toBe(structure.resaleValueCents);
    expect(view?.removal?.removalHaircutCents).toBe(0);

    const removed = removeBlock(damaged, FIELD, laterClock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['navBasisCents']).toBe(structure.resaleValueCents);
    expect(removed.data['removalHaircutCents']).toBe(0);
  });
});

describe('F-06: sell_perennial_fruit requires a lot id at the boundary', () => {
  test('an empty call is VALIDATION_ERROR and a supplied lot id reaches the handler', async () => {
    const session = await sessionWithState(peachBlock(2), 'peach-lot-id');
    const empty = await invokeTool(session, 'sell_perennial_fruit', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(empty.data)).toContain('lotId');

    const missing = await invokeTool(session, 'sell_perennial_fruit', {
      lotId: 'NO-SUCH-LOT',
    });
    expect(missing.code).toBe('NO_SUCH_LOT');
  });
});
