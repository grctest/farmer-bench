/** Apiary-to-orchard pollination-grade regressions (F106-01..F106-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createApiarySystem,
  pollinationSensitivity,
  rentedHivesForField,
  requiredHivesPerAcre,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { harvestBeeHazardFactor } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  establishBlock,
  harvestBlock,
  perennialBlockView,
  perennialRunHorizonYears,
  pruneBlock,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import {
  CROP_POLLINATION,
  PERENNIAL_BLOOM_WINDOWS,
} from '../../../src/farmbench/engine/pollination-crops.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';

const catalog = await loadCatalogBundle();
const SEED = 'apiary-orchard-pollination-grade';

function clockFor(
  day: number,
  yearIndex = 0,
  phase: 'night' | 'morning' = 'morning',
) {
  const phaseIndex = PHASES.indexOf(phase);
  return {
    yearIndex,
    day,
    phase,
    ticks: (yearIndex * 365 + (day - 1)) * PHASES.length + phaseIndex,
  };
}

function funded(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 500_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 500_000_000,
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

function withFieldAcres(state: FarmState, acres: number): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 ? { ...field, acres } : field,
    ),
  };
}

function strawberrySetup(day = 50) {
  const base = withFieldAcres(funded(), 1);
  const established = manageBees(
    base,
    { action: 'establish' },
    { catalog, seed: SEED },
  );
  if (established.code !== 'OK') throw new Error('apiary establish failed');
  const at50: FarmState = {
    ...established.state,
    clock: { ...established.state.clock, ...clockFor(50) },
  };
  const block = establishBlock(
    at50,
    'F-001',
    'strawberry',
    'open_center',
    at50.clock,
  );
  if (!block.ok) throw new Error(`block establish failed: ${block.code}`);
  const pruned = pruneBlock(block.state, 'F-001', block.state.clock);
  if (!pruned.ok) throw new Error(`prune failed: ${pruned.code}`);
  return {
    state: {
      ...pruned.state,
      clock: { ...pruned.state.clock, ...clockFor(day) },
    },
    colonyId: pruned.state.apiary[0]?.colony.id ?? '',
  };
}

function acceptBlockContract(state: FarmState): FarmState {
  const offers = manageApiaryContracts(
    state,
    { action: 'offers', fieldId: 'F-001' },
    { catalog, seed: SEED },
  );
  expect(offers.code).toBe('OK');
  const list = (offers.data as { offers: { offerId: string }[] }).offers;
  expect(list.length).toBeGreaterThan(0);
  const first = list[0];
  if (first === undefined) throw new Error('no block offer');
  const accepted = manageApiaryContracts(
    state,
    {
      action: 'accept_contract',
      offerId: first.offerId,
      hiveCount: 1,
    },
    { catalog, seed: SEED },
  );
  expect(accepted.code).toBe('OK');
  return accepted.state;
}

function runApiaryNight(state: FarmState, day: number): FarmState {
  const night = {
    ...state,
    clock: { ...state.clock, ...clockFor(day, state.clock.yearIndex, 'night') },
  };
  return createApiarySystem(catalog.apiary).run(night, {
    completedClock: night.clock,
    seed: SEED,
  }) as FarmState;
}

describe('apiary-orchard pollination grade', () => {
  test('F106-05 orchard profiles have pollination sensitivity and hive density', () => {
    for (const cropId of ['apple', 'grape', 'peach', 'cherry', 'strawberry']) {
      expect(CROP_POLLINATION[cropId]).toBeDefined();
      expect(pollinationSensitivity(cropId)).toBeGreaterThan(0);
      expect(requiredHivesPerAcre(cropId)).toBeGreaterThan(0);
      expect(
        PERENNIAL_BLOOM_WINDOWS[cropId as keyof typeof PERENNIAL_BLOOM_WINDOWS],
      ).toBeDefined();
    }
    // Annual crop sensitivities stay unchanged.
    expect(pollinationSensitivity('corn')).toBe(0);
    expect(pollinationSensitivity('canola')).toBe(0.5);
  });

  test('F106-01 run config horizon drives bearsWithinHorizon', async () => {
    const base = funded();
    const established = establishBlock(
      { ...base, clock: { ...base.clock, ...clockFor(1) } },
      'F-001',
      'apple',
      'open_center',
      { ...base.clock, ...clockFor(1) },
    );
    if (!established.ok) throw new Error('block establish failed');
    const defaultField = established.state.fields[0];
    if (defaultField === undefined) throw new Error('missing field');
    expect(
      perennialBlockView(established.state, defaultField)?.bearsWithinHorizon,
    ).toBe(false);

    const multiYear = await createRun({
      seed: SEED,
      catalog,
      runHorizonDays: 4 * 365,
    });
    expect(multiYear.state.runConfig?.runHorizonDays).toBe(1460);
    expect(perennialRunHorizonYears(multiYear.state)).toBe(4);
    const horizonState: FarmState = {
      ...established.state,
      runConfig: { ...established.state.runConfig, runHorizonDays: 4 * 365 },
    };
    const horizonField = horizonState.fields[0];
    if (horizonField === undefined) throw new Error('missing field');
    expect(
      perennialBlockView(horizonState, horizonField)?.bearsWithinHorizon,
    ).toBe(true);

    // The 365-day run still rejects a juvenile apple harvest.
    const juvenile = harvestBlock(
      established.state,
      'F-001',
      established.state.clock,
      SEED,
    );
    expect(juvenile).toEqual({ ok: false, code: 'NOT_BEARING' });

    // A bearing year inside the multi-year horizon harvests normally.
    const bearing: FarmState = {
      ...established.state,
      clock: { ...established.state.clock, ...clockFor(200, 3) },
    };
    const harvested = harvestBlock(bearing, 'F-001', bearing.clock, SEED);
    expect(harvested.ok).toBe(true);
  });

  test('F106-03 block pollination offer and contract accept', () => {
    const { state } = strawberrySetup(50);
    const offers = manageApiaryContracts(
      state,
      { action: 'offers', fieldId: 'F-001' },
      { catalog, seed: SEED },
    );
    expect(offers.code).toBe('OK');
    const list = (
      offers.data as {
        offers: {
          offerId: string;
          fieldId?: string;
          cropId?: string;
          startDay: number;
          endDay: number;
          requiredHives?: number;
        }[];
      }
    ).offers;
    const blockOffer = list.find((offer) => offer.fieldId === 'F-001');
    expect(blockOffer).toBeDefined();
    if (blockOffer === undefined) return;
    expect(blockOffer.cropId).toBe('strawberry');
    expect(blockOffer.startDay).toBe(90);
    expect(blockOffer.endDay).toBe(120);
    expect(blockOffer.requiredHives).toBe(1);

    const accepted = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: blockOffer.offerId,
        hiveCount: 1,
      },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    expect(contract?.fieldId).toBe('F-001');
    expect(contract?.cropId).toBe('strawberry');
    expect(
      accepted.state.apiarySeams?.some((seam) => seam.fieldId === 'F-001'),
    ).toBe(true);

    // A calendar fallback bound to an empty field is refused instead of
    // reserving colonies for a delivery that can never happen.
    const emptyBase = manageBees(
      funded(),
      { action: 'establish' },
      { catalog, seed: SEED },
    ).state;
    const emptyState: FarmState = {
      ...emptyBase,
      clock: { ...emptyBase.clock, ...clockFor(50) },
    };
    const calendarOffers = manageApiaryContracts(
      emptyState,
      { action: 'offers' },
      { catalog, seed: SEED },
    );
    const calendar = (
      calendarOffers.data as { offers: { offerId: string }[] }
    ).offers.find((offer) => offer.offerId.startsWith('POLL-0'));
    expect(calendar).toBeDefined();
    if (calendar === undefined) return;
    const empty = manageApiaryContracts(
      emptyState,
      {
        action: 'accept_contract',
        offerId: calendar.offerId,
        fieldId: 'F-001',
        hiveCount: 1,
      },
      { catalog, seed: SEED },
    );
    expect(empty.code).toBe('PRECONDITION_FAILED');
  });

  test('F106-04/F106-02 block bloom overlap feeds harvest grade and value', () => {
    const { state } = strawberrySetup(50);
    const acceptedState = acceptBlockContract(state);
    const bloomTick = runApiaryNight(acceptedState, 100);
    const contract = bloomTick.apiaryContracts?.[0];
    expect(contract?.bloomOverlapDays ?? 0).toBeGreaterThan(0);

    const harvestClock = { ...bloomTick.clock, ...clockFor(150) };
    const cleanState: FarmState = { ...bloomTick, clock: harvestClock };

    const cleanHarvest = harvestBlock(cleanState, 'F-001', harvestClock, SEED);
    expect(cleanHarvest.ok).toBe(true);
    if (!cleanHarvest.ok) return;

    // Compare against the same block with no delivered contract at all.
    const control = strawberrySetup(150);
    const controlHarvest = harvestBlock(
      control.state,
      'F-001',
      { ...control.state.clock, ...clockFor(150) },
      SEED,
    );
    expect(controlHarvest.ok).toBe(true);
    if (!controlHarvest.ok) return;
    expect(Number(cleanHarvest.data.pollinationFactor)).toBeGreaterThan(1);
    expect(Number(cleanHarvest.data.qualityFactor)).toBeGreaterThan(
      Number(controlHarvest.data.qualityFactor),
    );
    expect(cleanHarvest.data.grade).toBe('US No. 1');
    expect(controlHarvest.data.grade).toBe('US No. 1');

    // A completed bloom insecticide inside the block bloom window downgrades
    // the lot grade and value via the bee-hazard ceiling.
    const sprayedState: FarmState = {
      ...cleanState,
      workOrders: [
        ...cleanState.workOrders,
        {
          id: 'WO-ORCHARD-BLOOM-SPRAY',
          operation: 'spray',
          fieldId: 'F-001',
          acres: 1,
          status: 'complete',
          progressPct: 100,
          createdTick: clockFor(99).ticks,
          lastProgressTick: clockFor(100).ticks,
          effectData: {
            kind: 'spray_field',
            productId: 'insecticide-generic',
            rateLPerAcre: 2,
            growthStageAtApplication: 'flowering',
          },
        } as unknown as FarmState['workOrders'][number],
      ],
    };
    const sprayedHarvest = harvestBlock(
      sprayedState,
      'F-001',
      harvestClock,
      SEED,
    );
    expect(sprayedHarvest.ok).toBe(true);
    if (!sprayedHarvest.ok) return;
    expect(sprayedHarvest.data.grade).toBe('US No. 2');
    expect(Number(sprayedHarvest.data.beeHazardFactor)).toBeLessThan(1);
    expect(Number(sprayedHarvest.data.valueCents)).toBeLessThan(
      Number(cleanHarvest.data.valueCents),
    );
  });

  test('F106-06 rented hives credit the population share', () => {
    const { state } = strawberrySetup(50);
    const acceptedState = acceptBlockContract(state);
    const colonyId = acceptedState.apiary[0]?.colony.id ?? '';
    const atPopulation = (population: number): FarmState => ({
      ...acceptedState,
      apiary: acceptedState.apiary.map((entry) =>
        entry.colony.id === colonyId
          ? {
              ...entry,
              colony: {
                ...entry.colony,
                population,
                healthPct: 100,
              },
            }
          : entry,
      ),
    });
    const half = atPopulation(10_000);
    const full = atPopulation(20_000);
    const rented = (candidate: FarmState) =>
      rentedHivesForField(candidate, 'F-001', 0, 100);
    expect(rented(half)).toBeCloseTo(0.5, 6);
    expect(rented(full)).toBeCloseTo(1, 6);
  });

  test('F106-07/F106-08 settlement docks fee, standing and health once', () => {
    const { state } = strawberrySetup(50);
    const acceptedState = acceptBlockContract(state);
    const bloomTick = runApiaryNight(acceptedState, 100);
    const beforeSettle: FarmState = {
      ...bloomTick,
      workOrders: [
        ...bloomTick.workOrders,
        {
          id: 'WO-ORCHARD-BLOOM-SPRAY',
          operation: 'spray',
          fieldId: 'F-001',
          acres: 1,
          status: 'complete',
          progressPct: 100,
          createdTick: clockFor(99).ticks,
          lastProgressTick: clockFor(100).ticks,
          effectData: {
            kind: 'spray_field',
            productId: 'insecticide-generic',
            rateLPerAcre: 2,
            growthStageAtApplication: 'flowering',
          },
        } as unknown as FarmState['workOrders'][number],
      ],
    };
    const beekeeper = beforeSettle.neighbours?.find(
      (neighbour) => neighbour.kind === 'beekeeper',
    );
    const healthBefore = beforeSettle.apiary[0]?.colony.healthPct ?? 100;
    const standingBefore = beekeeper?.standing;
    const settled = runApiaryNight(beforeSettle, 145);
    const contract = settled.apiaryContracts?.[0];
    expect(contract?.bloomSpray).toBe(true);
    expect(contract?.beekeeperFeeDockShare).toBe(0.25);
    const healthAfter = settled.apiary[0]?.colony.healthPct ?? 0;
    expect(healthBefore - healthAfter).toBeGreaterThanOrEqual(4);
    const standingAfter = settled.neighbours?.find(
      (neighbour) => neighbour.kind === 'beekeeper',
    )?.standing;
    expect(standingAfter).toBeLessThan(standingBefore ?? 0);

    // Replaying the settlement night cannot repeat the standing or health hit.
    const replay = runApiaryNight(settled, 145);
    expect(
      healthAfter - (replay.apiary[0]?.colony.healthPct ?? 0),
    ).toBeLessThan(2);
    expect(
      replay.neighbours?.find((neighbour) => neighbour.kind === 'beekeeper')
        ?.standing,
    ).toBe(standingAfter);
  });

  test('F106-02 harvest bee hazard returns a grade ceiling only when exposed', () => {
    const { state } = strawberrySetup(50);
    const clock = { ...state.clock, ...clockFor(100) };
    const withSpray = harvestBeeHazardFactor({
      state: { ...state, clock },
      sprays: [
        {
          productId: 'insecticide-generic',
          growthStageAtApplication: 'flowering',
          completedOrdinal: 100,
        },
      ],
      clock,
      fieldId: 'F-001',
    });
    expect(withSpray.gradeCeiling).toBe('US No. 2');
    expect(withSpray.factor).toBeLessThan(1);
    const withoutSpray = harvestBeeHazardFactor({
      state: { ...state, clock },
      sprays: [],
      clock,
      fieldId: 'F-001',
    });
    expect(withoutSpray.gradeCeiling).toBeUndefined();
    expect(withoutSpray.factor).toBe(1);
  });
});
