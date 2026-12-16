/** v3 cross-file regressions: shop, workforce, security and direct-sale pricing. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  isValidSecuritySite,
  raiseSecurityAlarm,
} from '../../../src/farmbench/engine/farm-security.ts';
import { jobSatisfaction } from '../../../src/farmbench/engine/labour-management.ts';
import {
  fullConditionValueCents,
  repairQuoteCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  completeRepairJob,
  openRepairJob,
} from '../../../src/farmbench/engine/shop.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  attemptCertification,
  CERT_EXAM_COST_CENTS,
  CERT_RETRY_COOLDOWN_DAYS,
  WORKER_SPECIALTIES,
} from '../../../src/farmbench/engine/workforce.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';

// @lat: [[unit-engine#Engine unit tests#v3-crossfile-impl2]]
const catalog = await loadCatalogBundle();

describe('v3 cross-file: shop pricing and downtime', () => {
  test('quote uses full-condition basis and downtime gates capacity', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    expect(machine).toBeDefined();
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 10_000_000 },
      extendedSystems: {
        ...base.extendedSystems,
        shop: {
          parts: [{ partId: 'oil_filter', quantity: 2, arrivesDay: null }],
          jobs: [],
          bayHours: 16,
        },
      },
    };
    const opened = openRepairJob(
      state,
      machine!.machineId,
      'oil_filter',
      state.clock,
    );
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    const appliedGain = Math.min(20, Math.max(0, 100 - machine!.condition));
    const expectedQuote = repairQuoteCents(
      fullConditionValueCents(machine!),
      appliedGain,
      false,
    );
    expect(opened.data.costCents).toBe(expectedQuote);
    const workingMachine = opened.state.machinery.machines.find(
      (item) => item.machineId === machine!.machineId,
    );
    expect(workingMachine?.outOfService).toBe(true);
    expect(typeof workingMachine?.readyTick).toBe('number');
    expect(workingMachine?.repairTimeDays).toBeGreaterThanOrEqual(1);
    expect(workingMachine?.workshopJobId).toBeDefined();
    const clock = {
      ...state.clock,
      day: Math.min(365, state.clock.day + 10),
    };
    const completed = completeRepairJob(opened.state, opened.data.id, clock);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    const restored = completed.state.machinery.machines.find(
      (item) => item.machineId === machine!.machineId,
    );
    expect(restored?.outOfService).toBe(false);
    expect(restored?.readyTick).toBe(0);
    expect(() => assertStateInvariants(completed.state)).not.toThrow();
  });
});

describe('v3 cross-file: workforce and security', () => {
  test('certification retries are worker and attempt addressed', () => {
    const base = buildStartingState(catalog);
    const worker = {
      id: 'W-A',
      skill: WORKER_SPECIALTIES.machine_operator.minSkill,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      role: 'operator',
    };
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 1_000_000 },
      labour: { workers: [worker], wagesPayableCents: 0 },
      clock: { ...base.clock, day: 1, yearIndex: 0 },
    };
    let sawFailureData = false;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const result = attemptCertification(
        state,
        'W-A',
        'sprayer_applicator',
        state.clock,
        `worker-attempt-${attempt}`,
      );
      if (!result.ok) {
        sawFailureData = true;
        expect(result.data?.costCents).toBe(CERT_EXAM_COST_CENTS);
        expect(result.data?.nextAttemptDay).toBe(
          state.clock.day + CERT_RETRY_COOLDOWN_DAYS,
        );
        expect(result.data?.attempts).toBe(1);
        break;
      }
    }
    expect(sawFailureData).toBe(true);
  });

  test('payroll lateness lowers job satisfaction', () => {
    const worker = {
      id: 'W-B',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 10,
      payAccruedCents: 0,
      employed: true,
      role: 'operator',
    };
    const current = jobSatisfaction(worker, { fatigue: 10, stress: 10 });
    const late = jobSatisfaction(worker, { fatigue: 10, stress: 10 }, 10);
    expect(late).toBeLessThan(current);
  });

  test('security rejects unknown sites and keeps same-day alarm ids unique', () => {
    const base = buildStartingState(catalog);
    expect(isValidSecuritySite(base, 'yard')).toBe(true);
    expect(isValidSecuritySite(base, 'NO-SUCH-SITE')).toBe(false);
    const first = raiseSecurityAlarm(base, 'yard', base.clock, 'v3-security');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = raiseSecurityAlarm(
      first.state,
      'yard',
      base.clock,
      'v3-security',
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.data.id).not.toBe(first.data.id);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });
});

describe('v3 cross-file: direct-sale settlement terms', () => {
  test('standing and delivery-miss penalties move sell_direct price', () => {
    const base = buildStartingState(catalog);
    const entry = marketChannelsToolEntries.find(
      (candidate) => candidate.tool.name === 'sell_direct',
    );
    expect(entry).toBeDefined();
    const makeState = (standing: number, missBushels: number): FarmState => ({
      ...base,
      finance: { ...base.finance, cashCents: 10_000_000 },
      inventory: [
        {
          id: 'L-DIRECT-TEST',
          productId: 'potato',
          quantity: 100,
          unit: 'kg',
          valueCents: 300_000,
          grade: 'A',
        },
        ...base.inventory.filter((lot) => lot.productId !== 'potato'),
      ],
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          'delivery_miss:direct_csa': missBushels,
        },
      },
      extendedSystems: {
        ...base.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          directSalesDay: base.clock.day,
          directSalesYearIndex: base.clock.yearIndex,
          directSales: {},
          counterpartyStanding: { direct_csa: standing },
        },
      },
    });
    const sell = (state: FarmState) =>
      entry!.tool.invoke(
        state,
        {
          channel: 'direct_csa',
          crop: 'potato',
          quantity: 100,
          priceCents: 1,
          priceCentsPerKg: 1,
        },
        { catalog },
      );
    const high = sell(makeState(100, 0));
    const low = sell(makeState(0, 0));
    const missed = sell(makeState(100, 100));
    expect(high.code).toBe('OK');
    expect(low.code).toBe('OK');
    expect(missed.code).toBe('OK');
    const price = (result: { data: unknown }) =>
      (result.data as { priceCentsPerUnit: number }).priceCentsPerUnit;
    expect(price(high)).toBeGreaterThan(price(low));
    expect(price(missed)).toBeLessThan(price(high));
  });
});
