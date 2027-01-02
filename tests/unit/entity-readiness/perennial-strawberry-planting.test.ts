/** Entity-readiness regressions for the strawberry perennial block (F-01..F-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  blockStructureId,
  establishBlock,
  FIRST_BEARING_QUALITY_FACTOR,
  harvestBlock,
  perennialBlockAlerts,
  perennialBlockFactor,
  pruneBlock,
  recordBlockDiseasePressure,
  removeBlock,
  skippedYearMarkedField,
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

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'strawberry-planting-readiness';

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

function strawberryBlock(acres = 1): FarmState {
  const state = funded();
  const established = establishBlock(
    state,
    FIELD,
    'strawberry',
    'open_center',
    state.clock,
    acres,
  );
  if (!established.ok) throw new TypeError('establish failed');
  return established.state;
}

function withClock(
  state: FarmState,
  day: number,
  yearIndex = 0,
  phase: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning',
): FarmState {
  const phaseIndex = { morning: 0, afternoon: 1, evening: 2, night: 3 }[phase];
  const tick = (yearIndex * 365 + (day - 1)) * 4 + phaseIndex;
  return { ...state, clock: clockAtTick(tick) };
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

function ledgerBalance(state: FarmState, accountId: string): number {
  return accountBalanceCents(state.ledger, accountId);
}

describe('F-01: refused sample-grade fruit lots carry no NAV and dispose directly', () => {
  test('an over-cropped unpruned block mints a refused sample lot that stays out of NAV and clears once', async () => {
    let state = strawberryBlock(1);
    const thinDay = withClock(state, 120);
    const thinned = thinFruit(thinDay, FIELD, 100, thinDay.clock);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    state = withClock(thinned.state, 121);
    const navBefore = computeNav(state).total;
    const harvested = harvestBlock(state, FIELD, state.clock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    expect(harvested.data['grade']).toBe('sample');
    const lotId = harvested.data['lotId'] as string;
    const lot = harvested.state.inventory.find((entry) => entry.id === lotId) as
      | {
          readonly grade?: string | null;
          readonly refusalReason?: string | null;
          readonly valueCents: number;
        }
      | undefined;
    expect(lot?.grade).toBe('sample');
    expect(lot?.refusalReason).toBe('fruit_sample_grade');
    expect(computeNav(harvested.state).total).toBe(navBefore);

    const sellSession = await sessionWithState(
      harvested.state,
      'strawberry-refused-sell',
    );
    const refused = await invokeTool(sellSession, 'sell_perennial_fruit', {
      lotId,
    });
    expect(refused.code).toBe('QUALITY_REFUSED');

    const disposeSession = await sessionWithState(
      harvested.state,
      'strawberry-refused-dispose',
    );
    const lossesBefore = ledgerBalance(disposeSession.run.state, 'losses');
    const disposed = await invokeTool(
      disposeSession,
      'dispose_perennial_fruit',
      {
        lotId,
      },
    );
    expect(disposed.code).toBe('OK');
    expect((disposed.data as { costCents: number }).costCents).toBe(2_500);
    expect(
      disposeSession.run.state.inventory.some((entry) => entry.id === lotId),
    ).toBe(false);
    expect(
      ledgerBalance(disposeSession.run.state, 'losses') - lossesBefore,
    ).toBe(2_500);
    assertStateInvariants(disposeSession.run.state);

    const secondSession = await sessionWithState(
      disposeSession.run.state,
      'strawberry-refused-dispose-2',
    );
    const again = await invokeTool(secondSession, 'dispose_perennial_fruit', {
      lotId,
    });
    expect(again.code).toBe('NO_SUCH_LOT');
  });

  test('a cared-for lot settles once at book value with the provisional disclosure', async () => {
    let state = strawberryBlock(1);
    const pruneDay = withClock(state, 10);
    const pruned = pruneBlock(pruneDay, FIELD, pruneDay.clock);
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');
    const thinDay = withClock(pruned.state, 120);
    const thinned = thinFruit(thinDay, FIELD, 75, thinDay.clock);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    state = withClock(thinned.state, 121);
    const harvested = harvestBlock(state, FIELD, state.clock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const valueCents = harvested.data['valueCents'] as number;
    expect(valueCents).toBeGreaterThan(0);
    expect(harvested.data['provisional']).toBeDefined();
    const lotId = harvested.data['lotId'] as string;
    assertStateInvariants(harvested.state);

    const session = await sessionWithState(harvested.state, 'strawberry-sale');
    const cashBefore = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_perennial_fruit', { lotId });
    expect(sold.code).toBe('OK');
    expect(session.run.state.finance.cashCents - cashBefore).toBe(valueCents);
    expect(
      session.run.state.inventory.some((entry) => entry.id === lotId),
    ).toBe(false);
    assertStateInvariants(session.run.state);
  });
});

describe('F-02: stand disease has a live producer and blocks a clean replant', () => {
  test('a diseased predecessor stamps the replant and surfaces the disease alert', () => {
    let state = strawberryBlock(1);
    state = recordBlockDiseasePressure(state, FIELD, 60, state.clock);
    const removed = removeBlock(
      withClock(state, 2),
      FIELD,
      withClock(state, 2).clock,
    );
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('remove failed');
    const nextYear = withClock(removed.state, 3, 1);
    const replanted = establishBlock(
      nextYear,
      FIELD,
      'strawberry',
      'open_center',
      nextYear.clock,
      1,
    );
    expect(replanted.ok).toBe(true);
    if (!replanted.ok) throw new TypeError('replant failed');
    const block = fieldOf(replanted.state).perennialBlock;
    expect(block?.diseasePressurePct).toBeGreaterThan(0);
    expect(
      perennialBlockFactor(
        fieldOf(replanted.state),
        replanted.state.clock,
        SEED,
      ),
    ).toBeLessThan(1);
    const alert = perennialBlockAlerts(replanted.state).find(
      (entry) => entry.id === `perennial:disease:${FIELD}`,
    );
    expect(alert?.enablingTool).toBe('remove_perennial_block');
  });

  test('a clean predecessor replants with no disease stamp and a neutral health factor', () => {
    const state = strawberryBlock(1);
    const removed = removeBlock(
      withClock(state, 2),
      FIELD,
      withClock(state, 2).clock,
    );
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('remove failed');
    const nextYear = withClock(removed.state, 3, 1);
    const replanted = establishBlock(
      nextYear,
      FIELD,
      'strawberry',
      'open_center',
      nextYear.clock,
      1,
    );
    expect(replanted.ok).toBe(true);
    if (!replanted.ok) throw new TypeError('replant failed');
    const block = fieldOf(replanted.state).perennialBlock;
    expect(block?.diseasePressurePct ?? 0).toBe(0);
    expect(
      perennialBlockAlerts(replanted.state).some(
        (entry) => entry.id === `perennial:disease:${FIELD}`,
      ),
    ).toBe(false);
  });
});

describe('F-03: an unharvested bearing year is stamped skipped at the year boundary', () => {
  test('a year-end skipped marker is recorded when no harvest happened', () => {
    const state = strawberryBlock(1);
    const yearEnd = withClock(state, 365, 0, 'night');
    const field = fieldOf(state);
    const next = skippedYearMarkedField(yearEnd, field, yearEnd.clock);
    const history = next.perennialBlock?.yieldHistory ?? [];
    expect(
      history.some(
        (entry) =>
          entry.year === 0 && entry.skipped === true && entry.score === 0,
      ),
    ).toBe(true);
    expect(next.perennialBlock).toBeDefined();
  });

  test('a harvested year writes a real row and no skipped row', () => {
    const state = strawberryBlock(1);
    const harvestDay = withClock(state, 121);
    const harvested = harvestBlock(harvestDay, FIELD, harvestDay.clock, SEED);
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const history = fieldOf(harvested.state).perennialBlock?.yieldHistory ?? [];
    expect(
      history.some((entry) => entry.year === 0 && entry.skipped !== true),
    ).toBe(true);
    expect(history.some((entry) => entry.skipped === true)).toBe(false);
  });
});

describe('F-04: skipping thinning carries an over-crop penalty', () => {
  test('an unthinned block has a lower factor than one thinned to target', () => {
    const state = strawberryBlock(1);
    const day = withClock(state, 121);
    const unthinned = perennialBlockFactor(fieldOf(day), day.clock, SEED);
    const thinned = thinFruit(day, FIELD, 75, day.clock);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    const thinnedFactor = perennialBlockFactor(
      fieldOf(thinned.state),
      day.clock,
      SEED,
    );
    expect(unthinned).toBeLessThan(thinnedFactor);
  });
});

describe('F-05: capture-window alerts do not report "late" before the window opens', () => {
  test('a day-1 block gets nextOpenDay 90 and no late wording', () => {
    const state = strawberryBlock(1);
    const day1 = withClock(state, 1);
    const alerts = perennialBlockAlerts(day1);
    const thin = alerts.find((entry) => entry.id === `perennial:thin:${FIELD}`);
    expect(thin?.nextOpenDay).toBe(90);
    expect(thin?.message.toLowerCase()).not.toContain('late');
    const prune = alerts.find(
      (entry) => entry.id === `perennial:prune:${FIELD}`,
    );
    expect(prune?.message.toLowerCase()).not.toContain('late');
  });

  test('day 181 reports 31 days late with medium severity', () => {
    const state = strawberryBlock(1);
    const day181 = withClock(state, 181);
    const alert = perennialBlockAlerts(day181).find(
      (entry) => entry.id === `perennial:thin:${FIELD}`,
    );
    expect(alert?.message).toContain('31 day(s) late');
    expect(alert?.severity).toBe('medium');
  });
});

describe('F-06: pre-commitment readouts do not exceed the settled provisional value', () => {
  test('profile realizable value is haircut and age-adjusted and not above harvest', async () => {
    const session = await sessionWithState(
      withClock(strawberryBlock(1), 1),
      'strawberry-profile',
    );
    const profiles = await invokeTool(session, 'get_perennial_profiles', {});
    expect(profiles.code).toBe('OK');
    const strawberry = (
      profiles.data as {
        profiles: {
          cropId: string;
          realizableValueCentsPerAcre: number;
          grossBearingRevenueCentsPerAcre: number;
          firstBearingQualityFactor: number;
          provisionalHaircutPct: number;
        }[];
      }
    ).profiles.find((profile) => profile.cropId === 'strawberry');
    expect(strawberry).toBeDefined();
    expect(strawberry?.provisionalHaircutPct).toBe(50);
    expect(strawberry?.firstBearingQualityFactor).toBe(
      FIRST_BEARING_QUALITY_FACTOR,
    );
    expect(strawberry?.realizableValueCentsPerAcre).toBe(
      Math.round(
        (strawberry?.grossBearingRevenueCentsPerAcre ?? 0) *
          FIRST_BEARING_QUALITY_FACTOR *
          0.5,
      ),
    );

    let state = strawberryBlock(1);
    const pruneDay = withClock(state, 10);
    const pruned = pruneBlock(pruneDay, FIELD, pruneDay.clock);
    if (!pruned.ok) throw new TypeError('prune failed');
    const thinDay = withClock(pruned.state, 120);
    const thinned = thinFruit(thinDay, FIELD, 75, thinDay.clock);
    if (!thinned.ok) throw new TypeError('thin failed');
    state = withClock(thinned.state, 121);
    const harvested = harvestBlock(state, FIELD, state.clock, SEED);
    if (!harvested.ok) throw new TypeError('harvest failed');
    expect(harvested.data['valueCents'] as number).toBeLessThanOrEqual(
      strawberry?.realizableValueCentsPerAcre ?? 0,
    );
  });

  test('status realizable value uses the same haircut and age factor', async () => {
    const session = await sessionWithState(
      withClock(strawberryBlock(1), 1),
      'strawberry-status',
    );
    const status = await invokeTool(session, 'get_perennial_status', {});
    const block = (
      status.data as {
        blocks: {
          realizableValueCents: number;
          provisionalHaircutPct: number;
        }[];
      }
    ).blocks[0];
    expect(block?.provisionalHaircutPct).toBe(50);
    expect(block?.realizableValueCents).toBe(
      Math.round(14_000 * 110 * FIRST_BEARING_QUALITY_FACTOR * 0.5),
    );
  });
});

describe('F-07: sell_perennial_fruit declares a closed lotId schema', () => {
  test('an unknown argument is a VALIDATION_ERROR and consumes no lot', async () => {
    let state = strawberryBlock(1);
    const pruneDay = withClock(state, 10);
    const pruned = pruneBlock(pruneDay, FIELD, pruneDay.clock);
    if (!pruned.ok) throw new TypeError('prune failed');
    const thinDay = withClock(pruned.state, 120);
    const thinned = thinFruit(thinDay, FIELD, 75, thinDay.clock);
    if (!thinned.ok) throw new TypeError('thin failed');
    state = withClock(thinned.state, 121);
    const harvested = harvestBlock(state, FIELD, state.clock, SEED);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const lotId = harvested.data['lotId'] as string;
    const session = await sessionWithState(
      harvested.state,
      'strawberry-schema',
    );
    const rejected = await invokeTool(session, 'sell_perennial_fruit', {
      lotId,
      bogus: true,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.inventory.some((entry) => entry.id === lotId),
    ).toBe(true);
  });
});

describe('F-08: yearsToBearing and cost-vs-realizable labels agree', () => {
  test('a freshly established strawberry reports yearsToBearing 0 everywhere', async () => {
    const session = await sessionWithState(
      withClock(strawberryBlock(1), 1),
      'strawberry-years',
    );
    const status = await invokeTool(session, 'get_perennial_status', {});
    const blocks = (
      status.data as {
        blocks: {
          yearsToBearing: number;
          realizableValueMinusEstablishmentCostCents: number;
          realizableMinusSalvageCents: number;
        }[];
      }
    ).blocks;
    expect(blocks[0]?.yearsToBearing).toBe(0);
    expect(blocks[0]?.realizableValueMinusEstablishmentCostCents).toBeDefined();
    expect(blocks[0]?.realizableMinusSalvageCents).toBeDefined();
    const profiles = await invokeTool(session, 'get_perennial_profiles', {});
    const strawberry = (
      profiles.data as {
        profiles: { cropId: string; yearsToBearing: number }[];
      }
    ).profiles.find((profile) => profile.cropId === 'strawberry');
    expect(strawberry?.yearsToBearing).toBe(0);
  });
});

describe('F-09: strawberry establishment is reachable on the canonical opening via a partial block', () => {
  test('one acre establishes on the standard opening; a whole-field block is refused honestly', async () => {
    const run = await createRun({ seed: 'strawberry-canonical' });
    const session = createSession(run);
    const partial = await invokeTool(session, 'establish_perennial_block', {
      fieldId: FIELD,
      cropId: 'strawberry',
      trainingSystem: 'open_center',
      acres: 1,
    });
    expect(partial.code).toBe('OK');

    const secondRun = await createRun({ seed: 'strawberry-canonical-2' });
    const secondSession = createSession(secondRun);
    const cashBefore = secondSession.run.state.finance.cashCents;
    const oversized = await invokeTool(
      secondSession,
      'establish_perennial_block',
      {
        fieldId: FIELD,
        cropId: 'strawberry',
        trainingSystem: 'spur_pruned',
      },
    );
    expect(oversized.code).toBe('INSUFFICIENT_CASH');
    expect(secondSession.run.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('F-10: block NAV and salvage carry structure resale with no age term', () => {
  test('the structure resale is unchanged after two years and removal credits it once', () => {
    const state = strawberryBlock(1);
    const structureId = blockStructureId(FIELD);
    const recorded =
      state.structures.find((entry) => entry.id === structureId)
        ?.resaleValueCents ?? 0;
    expect(recorded).toBeGreaterThan(0);
    const aged = withClock(state, 100, 2);
    expect(
      aged.structures.find((entry) => entry.id === structureId)
        ?.resaleValueCents,
    ).toBe(recorded);
    const removed = removeBlock(aged, FIELD, aged.clock);
    expect(removed.ok).toBe(true);
    if (!removed.ok) throw new TypeError('removal failed');
    expect(removed.data['salvageValueCents']).toBe(recorded);
    expect(
      removed.state.structures.some((entry) => entry.id === structureId),
    ).toBe(false);
    expect(
      removed.state.fields.some((field) => field.perennialBlock !== undefined),
    ).toBe(false);
  });
});
