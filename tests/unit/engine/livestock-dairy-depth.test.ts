/** Livestock and dairy depth: cohorts, lactation, feed, health and housing at scale. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  deriveMilkComponents,
  dryOffEconomics,
  milkAndBlock,
  milkComponentPricing,
  rebreedingStatus,
  shouldDryOff,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  cohortStatus,
  processorPickupOutcome,
  processorPickupPenaltyPct,
} from '../../../src/farmbench/engine/livestock-health.ts';
import { transportWelfare } from '../../../src/farmbench/engine/livestock-welfare.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

const PARLOR = {
  machineId: 'M-PARLOR',
  equipmentId: 'milking_parlor',
  condition: 100,
  engineHours: null,
  resaleValueCents: 0,
  parlorStalls: 24,
};

/** Dairy herd. */
function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 1_000,
    manureKg: 0,
    lactationDay: 150,
    scc: 150,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

/** State with dairy. */
function stateWithDairy(
  state: FarmState,
  overrides: Partial<HerdState> = {},
): FarmState {
  return {
    ...state,
    machinery: {
      machines: [...state.machinery.machines, { ...PARLOR }],
    },
    livestock: [
      ...state.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
      dairyHerd(overrides),
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#— livestock and dairy depth]]
describe('— livestock and dairy depth', () => {
  test('milk component pricing pays fat/protein and discounts SCC', () => {
    const rich = milkComponentPricing({
      fatPct: 4.2,
      proteinPct: 3.4,
      scc: 150,
    });
    const thin = milkComponentPricing({
      fatPct: 3.2,
      proteinPct: 2.9,
      scc: 390,
    });
    expect(rich.netMultiplier).toBeGreaterThan(thin.netMultiplier);
    expect(rich.sccDiscount).toBeGreaterThanOrEqual(1);
    expect(thin.sccDiscount).toBeLessThan(1);
    const derived = deriveMilkComponents({
      daysInMilk: 150,
      scc: 150,
      mastitisCases: 0,
    });
    expect(derived.fatPct).toBeGreaterThan(3.5);
    expect(derived.proteinPct).toBeGreaterThan(3);
    expect(
      dryOffEconomics({
        daysInMilk: 250,
        milkKgPerDay: 22,
        feedKgPerHead: 22,
        head: 10,
        feedValueCentsPerKg: 30,
      }).eligible,
    ).toBe(true);
  });

  test('milk collect settles on components and SCC', async () => {
    /** Collect. */
    async function collect(scc: number, lactationDay: number) {
      const session = createSession(await createRun({ seed: 'stream-c-milk' }));
      session.run = {
        ...session.run,
        state: stateWithDairy(session.run.state, { scc, lactationDay }),
      };
      const result = await invokeTool(session, 'manage_livestock', {
        action: 'collect',
        herdId: 'H-D01',
        product: 'milk',
      });
      expect(result.code).toBe('OK');
      return result.data as {
        valueCents: number;
        milkFatPct: number;
        milkProteinPct: number;
        componentMultiplier: number;
        sccDiscount: number;
        netPriceMultiplier: number;
      };
    }
    const clean = await collect(120, 200);
    const dirty = await collect(390, 200);
    expect(clean.milkFatPct).toBeGreaterThan(0);
    expect(clean.milkProteinPct).toBeGreaterThan(0);
    expect(clean.netPriceMultiplier).toBeGreaterThan(dirty.netPriceMultiplier);
    expect(clean.valueCents).toBe(dirty.valueCents);
  });

  test('milk product sales expose component sale data', async () => {
    /** Sell. */
    async function sell(scc: number, lactationDay: number) {
      const session = createSession(await createRun({ seed: 'stream-c-sale' }));
      const state = stateWithDairy(session.run.state, { scc, lactationDay });
      session.run = {
        ...session.run,
        state: {
          ...state,
          inventory: [
            ...state.inventory,
            {
              id: 'L-MILK',
              productId: 'milk',
              quantity: 500,
              unit: 'lb',
              valueCents: 21_000,
              processedFromLotId: 'L-RAW-MILK',
            },
          ],
        },
      };
      const result = await invokeTool(session, 'sell_product', {
        product: 'milk',
        qty: 100,
      });
      expect(result.code).toBe('OK');
      return result.data as {
        revenueCents: number;
        milkFatPct: number;
        milkNetPriceMultiplier: number;
      };
    }
    const good = await sell(120, 220);
    const poor = await sell(390, 220);
    expect(good.milkFatPct).toBeGreaterThan(0);
    expect(good.milkNetPriceMultiplier).toBeGreaterThan(
      poor.milkNetPriceMultiplier,
    );
    expect(good.revenueCents).toBeGreaterThan(poor.revenueCents);
  });

  test('rebreeding pressure blocks too-early breeding and reports interval', async () => {
    const status = rebreedingStatus({
      species: 'cow',
      daysSinceBirth: 10,
      gestationDays: 283,
    });
    expect(status.eligible).toBe(false);
    expect(status.voluntaryWaitDays).toBe(60);
    expect(status.targetCalvingIntervalDays).toBe(343);

    const session = createSession(
      await createRun({ seed: 'stream-c-rebreed' }),
    );
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, {
        daysSinceBirth: 10,
      }),
    };
    const tooSoon = await invokeTool(session, 'manage_livestock', {
      action: 'breed',
      herdId: 'H-D01',
    });
    expect(tooSoon.code).toBe('REBREEDING_TOO_SOON');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === 'H-D01' ? { ...herd, daysSinceBirth: 500 } : herd,
        ),
      },
    };
    session.run = { ...session.run, seed: 'seed-3' };
    const bred = await invokeTool(session, 'manage_livestock', {
      action: 'breed',
      herdId: 'H-D01',
    });
    expect(bred.code).toBe('OK');
    const data = bred.data as {
      rebreeding: { eligible: boolean; daysOpen: number };
    };
    expect(data.rebreeding.eligible).toBe(true);
    expect(data.rebreeding.daysOpen).toBe(440);
  });

  test('dry-off stops milk and reports feed savings', async () => {
    const session = createSession(await createRun({ seed: 'stream-c-dry' }));
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, {
        lactationDay: 220,
        productUnits: 50,
      }),
    };
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dry_off',
      herdId: 'H-D01',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      feedSavedKgPerDay: number;
      milkForgoneKgPerDay: number;
    };
    expect(data.feedSavedKgPerDay).toBeGreaterThan(0);
    expect(data.milkForgoneKgPerDay).toBeGreaterThan(0);
    const herd = session.run.state.livestock.find(
      (herd) => herd.id === 'H-D01',
    );
    expect(herd?.lactationDay).toBe(245);
    expect(herd?.productUnits).toBe(0);
  });

  test('shouldDryOff defaults to the calibrated day-245 authority', () => {
    expect(shouldDryOff(0)).toBe(false);
    expect(shouldDryOff(244)).toBe(false);
    expect(shouldDryOff(245)).toBe(true);
    expect(shouldDryOff(305)).toBe(true);
    expect(shouldDryOff(400)).toBe(true);
    expect(shouldDryOff(244, 60)).toBe(false);
    expect(shouldDryOff(245, 60)).toBe(true);
    expect(shouldDryOff(274, 30)).toBe(false);
    expect(shouldDryOff(275, 30)).toBe(true);
    expect(() => shouldDryOff(-1)).toThrow(RangeError);
  });

  test('dry-off tool is idempotent once the cow is at the calibrated dry day', async () => {
    const session = createSession(
      await createRun({ seed: 'stream-c-dry-day' }),
    );
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, { lactationDay: 245 }),
    };
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dry_off',
      herdId: 'H-D01',
    });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({ alreadyDry: true, daysInMilk: 245 });
    expect(
      session.run.state.livestock.find((herd) => herd.id === 'H-D01')
        ?.lactationDay,
    ).toBe(245);
  });

  test('dry-off tool succeeds in the 245-305 dry window without rewinding the clock', async () => {
    const session = createSession(
      await createRun({ seed: 'stream-c-dry-window' }),
    );
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, { lactationDay: 260 }),
    };
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dry_off',
      herdId: 'H-D01',
    });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({ alreadyDry: true, daysInMilk: 260 });
    expect(
      session.run.state.livestock.find((herd) => herd.id === 'H-D01')
        ?.lactationDay,
    ).toBe(260);
  });

  test('dry-off tool still refuses an uneconomic early dry-off', async () => {
    const session = createSession(
      await createRun({ seed: 'stream-c-dry-early' }),
    );
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, { lactationDay: 100 }),
    };
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dry_off',
      herdId: 'H-D01',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data).toMatchObject({
      reason: 'dry-off before 200 days in milk is not economical',
    });
  });

  test('milk collect dumps on the unified block reasons', async () => {
    /** Collect with overrides. */
    async function collectWith(overrides: Partial<HerdState>) {
      const session = createSession(
        await createRun({ seed: 'stream-c-block' }),
      );
      session.run = {
        ...session.run,
        state: stateWithDairy(session.run.state, {
          productUnits: 100,
          ...overrides,
        }),
      };
      const result = await invokeTool(session, 'manage_livestock', {
        action: 'collect',
        herdId: 'H-D01',
        product: 'milk',
      });
      return { result, state: session.run.state };
    }
    // High SCC dumps the held milk with the unified SCC reason.
    const sccDumped = await collectWith({ scc: 760 });
    expect(sccDumped.result.code).toBe('SCC_DUMPED');
    expect(sccDumped.result.data).toMatchObject({
      blockReason: 'SCC',
      dumpedUnits: 100,
    });
    expect(
      sccDumped.state.livestock.find((herd) => herd.id === 'H-D01')
        ?.productUnits,
    ).toBe(0);
    // Clean milk still collects with component pricing.
    const clean = await collectWith({ scc: 150 });
    expect(clean.result.code).toBe('OK');
    expect(
      clean.state.livestock.find((herd) => herd.id === 'H-D01')?.productUnits,
    ).toBe(0);
  });

  test('milk collect and sell share the withdrawal block reason', async () => {
    const session = createSession(await createRun({ seed: 'stream-c-wd' }));
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, { productUnits: 100 }),
    };
    const treated = await invokeTool(session, 'manage_livestock', {
      action: 'treat',
      herdId: 'H-D01',
      product: 'antibiotic',
      doseMgPerKg: 5,
      weightKg: 600,
      route: 'oral',
    });
    expect(treated.code).toBe('OK');
    const herd = session.run.state.livestock.find(
      (herd) => herd.id === 'H-D01',
    );
    expect(herd?.treatments?.length).toBeGreaterThan(0);
    const blocked = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-D01',
      product: 'milk',
    });
    expect(blocked.code).toBe('WITHDRAWAL_BLOCKED');
    // Per-head gate reports the unified withdrawal reason first.
    expect(blocked.data).toMatchObject({ herdId: 'H-D01' });
    // The direct gate agrees with the unified milking gate.
    const direct = milkAndBlock(
      {
        id: 'H-D01',
        daysInMilk: 150,
        peakYieldKg: 27,
        somaticCellCount: 150,
        mastitisCases: 0,
      },
      { withdrawalActive: true },
    );
    expect(direct.saleBlocked).toBe(true);
    expect(direct.blockReason).toBe('WITHDRAWAL');
  });

  test('milk sales refuse withdrawal and high-SCC milk like collect does', async () => {
    /** Sell with overrides. */
    async function sellWith(overrides: Partial<HerdState>) {
      const session = createSession(
        await createRun({ seed: 'stream-c-ssale' }),
      );
      const state = stateWithDairy(session.run.state, overrides);
      session.run = {
        ...session.run,
        state: {
          ...state,
          inventory: [
            ...state.inventory,
            {
              id: 'L-MILK-BLOCK',
              productId: 'milk',
              quantity: 500,
              unit: 'lb',
              valueCents: 21_000,
              origin: { herdId: 'H-D01', yearIndex: 0, day: 1 },
            },
          ],
        },
      };
      return invokeTool(session, 'sell_product', { product: 'milk', qty: 100 });
    }
    const sccBlocked = await sellWith({ scc: 760 });
    expect(sccBlocked.code).toBe('SCC_DUMPED');
    expect(sccBlocked.data).toMatchObject({
      productId: 'milk',
      blockReason: 'SCC_REJECTED',
    });
    const session = createSession(await createRun({ seed: 'stream-c-wsale' }));
    session.run = {
      ...session.run,
      state: stateWithDairy(session.run.state, {}),
    };
    const treated = await invokeTool(session, 'manage_livestock', {
      action: 'treat',
      herdId: 'H-D01',
      product: 'antibiotic',
      doseMgPerKg: 5,
      weightKg: 600,
      route: 'oral',
    });
    expect(treated.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-MILK-WD',
            productId: 'milk',
            quantity: 500,
            unit: 'lb',
            valueCents: 21_000,
          },
        ],
      },
    };
    const withdrawalBlocked = await invokeTool(session, 'sell_product', {
      product: 'milk',
      qty: 100,
    });
    expect(withdrawalBlocked.code).toBe('WITHDRAWAL_BLOCKED');
    // Product sales go through the unified livestock sale gate, so the
    // withdrawal block now reports the herd scope and remaining clock.
    expect(withdrawalBlocked.data).toMatchObject({
      productId: 'milk',
      species: ['dairy_cow'],
      herdId: 'H-D01',
      reason: 'herd H-D01 sale blocked by withdrawal gate',
      withdrawalTicksRemaining: 48,
    });
  });

  test('tick milk is monotone in ration: less feed never raises milk', async () => {
    const system = createLivestockSystem(catalog.animals);
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    /** Tick milk for a reserve level. */
    function tickMilk(feedReserveKg: number): number {
      const starting = buildStartingState(catalog);
      const state: FarmState = {
        ...starting,
        livestock: [dairyHerd({ productUnits: 0, feedReserveKg })],
      };
      const next = system.run(state, {
        completedClock: { ...state.clock, phase: 'night' as const },
        seed: 'stream-c-monotone',
      }) as FarmState;
      return (
        next.livestock.find((herd) => herd.id === 'H-D01')?.productUnits ?? 0
      );
    }
    const none = tickMilk(0);
    const quarter = tickMilk(5);
    const half = tickMilk(11);
    const full = tickMilk(100);
    expect(none).toBe(0);
    expect(quarter).toBeLessThanOrEqual(half);
    expect(half).toBeLessThanOrEqual(full);
    expect(full).toBeGreaterThan(0);
  });

  test('tick dry-off uses the calibrated 245-day threshold with a notice', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const system = createLivestockSystem(catalog.animals);
    /** Tick a dairy herd at a lactation day. */
    function tickAt(lactationDay: number) {
      const starting = buildStartingState(catalog);
      const state: FarmState = {
        ...starting,
        livestock: [
          dairyHerd({
            lactationDay,
            productUnits: 0,
            feedReserveKg: 500,
            feedReserveValueCents: 15_000,
            waterReserveL: 1000,
          }),
        ],
      };
      return system.run(state, {
        completedClock: { ...state.clock, phase: 'night' as const },
        seed: 'stream-c-dryoff',
      }) as FarmState;
    }
    const milking = tickAt(243);
    expect(
      milking.livestock.find((herd) => herd.id === 'H-D01')?.productUnits ?? 0,
    ).toBeGreaterThan(0);
    expect(milking.notices.some((notice) => notice.code === 'DRY_OFF')).toBe(
      false,
    );
    const dry = tickAt(244);
    expect(
      dry.livestock.find((herd) => herd.id === 'H-D01')?.productUnits ?? 0,
    ).toBe(0);
    expect(dry.notices.some((notice) => notice.code === 'DRY_OFF')).toBe(true);
  });

  test('a missed processor pickup reschedules and discounts the receivable', async () => {
    const seed = 'stream-c-pickup';
    const day = 1;
    const yearIndex = 0;
    const phase = 'night';
    const weather = dailyWeather(seed, day);
    let itemId = '';
    for (let index = 0; index < 1_000; index += 1) {
      const candidate = `PROC-TEST-${index}`;
      const outcome = processorPickupOutcome({
        seed,
        day,
        yearIndex,
        phase,
        itemId: candidate,
        welfareScore: 60,
        precipMm: weather.precipMm,
        tMaxC: weather.tMaxC,
      });
      if (outcome.missed) {
        itemId = candidate;
        break;
      }
    }
    expect(itemId.length).toBeGreaterThan(0);

    const session = createSession(await createRun({ seed }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        scheduled: [
          ...session.run.state.scheduled,
          {
            id: itemId,
            dueDay: day,
            dueYearIndex: yearIndex,
            kind: 'processing',
            amountCents: 100_000,
            productId: 'sheep',
            quantity: 2,
            unit: 'head',
          },
        ],
      },
    };
    await invokeTool(session, 'advance_one_day');
    const notices = session.run.state.notices.filter(
      (notice) => notice.code === 'PROCESSOR_PICKUP_MISSED',
    );
    expect(notices.length).toBeGreaterThan(0);
    const rescheduled = session.run.state.scheduled.find(
      (item) => item.id === itemId,
    );
    expect(rescheduled?.amountCents ?? 0).toBeLessThan(100_000);
    expect(rescheduled?.dueDay).not.toBe(day);
    const cutCents = 100_000 - (rescheduled?.amountCents ?? 0);
    expect(cutCents).toBeGreaterThan(0);
    expect(rescheduled?.missedPickupCents).toBe(cutCents);
    expect(rescheduled?.pickupMissCount).toBe(1);
  });

  test('a repeat pickup miss only delays and never re-discounts', () => {
    expect(processorPickupPenaltyPct(15, 0)).toBe(15);
    expect(processorPickupPenaltyPct(15, 1)).toBe(0);
    expect(processorPickupPenaltyPct(10, 4)).toBe(0);
  });

  test('cohort growth reports stage and market readiness', () => {
    const status = cohortStatus({
      id: 'H-B01',
      speciesId: 'broiler',
      head: 500,
      valueCents: 200_000,
      avgWeightKg: 1.2,
      daysSinceBirth: 25,
    });
    if (status === null) throw new Error('cohort status missing');
    expect(status.stage).toBe('grower');
    expect(status.dailyGainKg).toBeGreaterThan(0);
    expect(status.daysToMarket).toBeGreaterThan(0);
    expect(status.readyForMarket).toBe(false);
  });

  test('cull transport is state-derived, not priced from caller marks', async () => {
    /** Cull. */
    async function cull(condition: 'careful' | 'poor') {
      const session = createSession(await createRun({ seed: 'stream-c-cull' }));
      const result = await invokeTool(session, 'cull_livestock', {
        herdId: 'H-001',
        headCount: 2,
        transportCondition: condition,
        transportHours: 20,
      });
      expect(result.code).toBe('OK');
      return result.data as {
        ignoredArgs: readonly string[];
        payoutCents: number;
        transportCondition: string;
        transportScore: number;
        welfareViolation: boolean;
      };
    }
    const careful = await cull('careful');
    const poor = await cull('poor');
    expect(careful.ignoredArgs).toContain('transportCondition');
    expect(poor.ignoredArgs).toContain('transportHours');
    expect(careful.payoutCents).toBe(poor.payoutCents);
    expect(careful.transportScore).toBe(poor.transportScore);
    expect(careful.transportCondition).toBe('standard');
    expect(poor.welfareViolation).toBe(false);
    expect(
      transportWelfare({
        condition: 'poor',
        hours: 30,
        head: 10,
        welfareScore: 80,
      }).violation,
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(cohortStatus).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(deriveMilkComponents).not.toBeAny();
expectTypeOf(dryOffEconomics).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(milkAndBlock).not.toBeAny();
expectTypeOf(milkComponentPricing).not.toBeAny();
expectTypeOf(processorPickupOutcome).not.toBeAny();
expectTypeOf(rebreedingStatus).not.toBeAny();
expectTypeOf(shouldDryOff).not.toBeAny();
expectTypeOf(transportWelfare).not.toBeAny();
