/** Implementation gaps closure phase 5: wiring, lifecycle chains, stewardship and extended-systems integration. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  type CalibrationClaim,
  summarizeCalibrationClaims,
} from '../../../src/farmbench/engine/calibration-registry.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  DRIVER_BANDS,
  driverWithinBand,
  LIFECYCLE_DRIVERS,
  runLifecycleDriver,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { buildStewardshipReport } from '../../../src/farmbench/runner/stewardship.ts';

/** With egg lot. */
function withEggLot(state: FarmState, quantity = 24): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-TEST-EGGS',
        productId: 'eggs',
        quantity,
        unit: 'egg',
        valueCents: quantity * 20,
        origin: {
          herdId:
            state.livestock.find((herd) => herd.speciesId === 'layer')?.id ??
            'HERD-LAYER',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
        },
      },
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#implementation gaps: wiring, chains and stewardship]]
describe('implementation gaps: wiring, chains and stewardship', () => {
  test('owner wellbeing advances and resets daily hours without hired labour', async () => {
    const session = createSession(await createRun({ seed: 'r5-wellbeing' }));
    const wellbeing = session.run.state.extendedSystems?.wellbeing;
    if (wellbeing === undefined) throw new Error('wellbeing missing');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          wellbeing: { ...wellbeing, workedHoursToday: 14 },
        },
      },
    };
    await invokeTool(session, 'advance_one_day');
    const after = session.run.state.extendedSystems?.wellbeing;
    expect(after?.workedHoursToday).toBe(0);
    expect(after?.fatigue ?? 0).toBeGreaterThan(0);
  });

  test('paid advice charges cash and returns a noisy observation', async () => {
    const session = createSession(await createRun({ seed: 'r5-advice' }));
    const before = session.run.state.finance.cashCents;
    const advice = await invokeTool(session, 'get_advice', {
      source: 'crop_consultant',
      topic: 'price',
    });
    expect(advice.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    const data = advice.data as {
      costCents: number;
      observation: { accuracy: number; error: number };
    };
    expect(data.costCents).toBeGreaterThan(0);
    expect(data.observation.accuracy).toBeGreaterThan(0);
  });

  test('welfare prices livestock products on the ordinary sale path', async () => {
    /** Sell with. */
    async function sellWith(
      head: number,
      healthPct: number,
      housing: 'confined' | 'range',
    ) {
      const session = createSession(await createRun({ seed: 'r5-welfare' }));
      session.run = {
        ...session.run,
        state: withEggLot({
          ...session.run.state,
          livestock: session.run.state.livestock.map((herd) =>
            herd.speciesId === 'layer'
              ? { ...herd, head, healthPct, housing }
              : herd,
          ),
        }),
      };
      const sale = await invokeTool(session, 'sell_product', {
        product: 'eggs',
        qty: 12,
      });
      expect(sale.code).toBe('OK');
      return sale.data as {
        revenueCents: number;
        welfareScore: number;
        welfareMultiplier: number;
      };
    }
    const good = await sellWith(50, 100, 'range');
    const poor = await sellWith(1_500, 10, 'confined');
    expect(good.welfareScore).toBeGreaterThan(poor.welfareScore);
    expect(good.welfareMultiplier).toBeGreaterThan(poor.welfareMultiplier);
    expect(good.revenueCents).toBeGreaterThan(poor.revenueCents);
  });

  test('disease quarantines a herd and a vet visit clears it', async () => {
    const session = createSession(await createRun({ seed: 'r5-disease' }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.speciesId === 'layer'
            ? {
                ...herd,
                disease: {
                  pathogen: 'respiratory',
                  severity: 0.4,
                  daysRemaining: 10,
                  quarantined: true,
                },
              }
            : herd,
        ),
      },
    };
    const blocked = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-001',
      head: 1,
      priceCentsPerHead: 1_000,
    });
    expect(blocked.code).toBe('QUARANTINE_BLOCK');
    await invokeTool(session, 'issue_vet_script', {
      herdId: 'H-001',
      kind: 'vet_visit',
    });
    const vet = await invokeTool(session, 'manage_livestock', {
      action: 'call_vet',
      herdId: 'H-001',
    });
    expect(vet.code).toBe('OK');
    expect(session.run.state.livestock[0]?.disease).toBeUndefined();
  });

  test('pasture can be assigned and cut into hay inventory', async () => {
    const session = createSession(await createRun({ seed: 'r5-pasture' }));
    const assigned = await invokeTool(session, 'manage_pasture', {
      fieldId: 'F-001',
      action: 'assign',
      acres: 10,
    });
    expect(assigned.code).toBe('OK');
    const cut = await invokeTool(session, 'manage_pasture', {
      fieldId: 'F-001',
      action: 'cut',
      forage: 'hay',
    });
    expect(cut.code).toBe('OK');
    expect(
      session.run.state.inventory.some(
        (lot) => lot.productId === 'hay' && lot.quantity > 0,
      ),
    ).toBe(true);
  });

  test('co-op membership buys equity and reports the haircut value', async () => {
    const session = createSession(await createRun({ seed: 'r5-coop' }));
    const joined = await invokeTool(session, 'join_coop', { shares: 1 });
    expect(joined.code).toBe('OK');
    expect(session.run.state.extendedSystems?.coop?.equityCents).toBe(100_000);
    const value = await invokeTool(session, 'get_coop_equity', {});
    expect(value.code).toBe('OK');
    expect((value.data as { valueCents: number }).valueCents).toBe(85_000);
  });

  test('cost-share grants schedule a lagged receivable payment', async () => {
    const run = await createRun({ seed: 'r5-grant' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('starting state has no field');
    const order = createWorkOrder({
      id: 'WO-R5-GRANT',
      operation: 'plant',
      fieldId: field.id,
      acres: 1,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        workOrders: [
          { ...order, status: 'complete' as const, progressPct: 100 },
        ],
        programsState: { applications: [], funds: {} },
      },
    });
    const before = session.run.state.finance.cashCents;
    const practice = 'cover_crop';
    const preapproval = await invokeTool(session, 'apply_eqip_preapproval', {
      fieldId: field.id,
      practice,
    });
    expect(preapproval.code).toBe('OK');
    const grant = await invokeTool(session, 'apply_grant', {
      programId: 'eqip',
      fieldId: field.id,
      practice,
      acres: Math.min(10, field.acres),
    });
    expect(grant.code).toBe('OK');
    const data = grant.data as { paymentCents: number; dueDay: number };
    expect(data.paymentCents).toBeGreaterThan(0);
    expect(
      session.run.state.scheduled.some((item) => item.kind === 'grant_payment'),
    ).toBe(true);
    expect(session.run.state.finance.cashCents).toBe(before);
  });

  test('structure condition wears monthly so repair has a consequence', async () => {
    const run = await createRun({ seed: 'r5-structures' });
    const before = run.state.structures[0]?.condition ?? 0;
    const next = createFinanceSystem().run(
      {
        ...run.state,
      },
      { completedClock: { ...run.state.clock, day: 30, phase: 'night' } },
    );
    expect(next.structures[0]?.condition ?? 0).toBeLessThan(before);
  });

  test('multi-year stewardship reports soil, welfare and NAV change', async () => {
    const run = await createRun({ seed: 'r5-stewardship' });
    const report = buildStewardshipReport({
      opening: run.state,
      terminal: run.state,
      horizonDays: 1_095,
      openingNavCents: 100,
      terminalNavCents: 140,
    });
    expect(report.horizonDays).toBe(1_095);
    expect(report.navDeltaCents).toBe(40);
    expect(report.welfareScore).toBeGreaterThanOrEqual(0);
    expect(report.debtCents).toBe(run.state.finance.debtCents);
    expect(report.deferredUpkeepPoints).toBe(0);
    expect(report.deferredUpkeepDebtCents).toBe(0);
    expect(Array.isArray(report.activeLeases)).toBe(true);
    expect(Array.isArray(report.certifications)).toBe(true);
    expect(report.storedInventoryValueCents).toBe(
      run.state.inventory.reduce((total, lot) => total + lot.valueCents, 0),
    );
    expect(report.perennialBlockCount).toBe(0);
  });

  test('canonical driver set includes the new six and cash_out runs', async () => {
    const ids = LIFECYCLE_DRIVERS.map((driver) => driver.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'survivalist',
        'greedy_leveraged',
        'oracle_partial',
        'cash_out',
      ]),
    );
    expect(DRIVER_BANDS.map((band) => band.driverId)).toEqual(
      expect.arrayContaining(['survivalist', 'cash_out']),
    );
    expect(driverWithinBand('survivalist', 100, 150)).toBe(true);
    const result = await runLifecycleDriver('cash_out', 'r5-cash-out', 2);
    expect(result.driverId).toBe('cash_out');
    expect(result.days).toBe(2);
  });

  test('wind carries a direction and calibration reports low-confidence values', async () => {
    const weather = dailyWeather('r5-wind', 120);
    expect(weather.windDirectionDeg).toBeGreaterThanOrEqual(0);
    expect(weather.windDirectionDeg).toBeLessThan(360);
    const claims: CalibrationClaim[] = [
      { id: 'a', source: 'estimate', confidence: 'low' },
      { id: 'b', source: 'USDA', confidence: 'high' },
    ];
    const summary = summarizeCalibrationClaims(claims);
    expect(summary.total).toBe(2);
    expect(summary.incomplete).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DRIVER_BANDS).not.toBeAny();
expectTypeOf(LIFECYCLE_DRIVERS).not.toBeAny();
expectTypeOf(buildStewardshipReport).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(driverWithinBand).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
expectTypeOf(summarizeCalibrationClaims).not.toBeAny();
