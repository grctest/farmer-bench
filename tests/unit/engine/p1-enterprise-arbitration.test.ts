import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CONTRACTOR_CANCELLATION_PCT,
  cancellationPenaltyFromCostCents,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  buildDigester,
  convertFieldToEnergy,
  diversifiedDecommissionLiabilityCents,
  energyNavDeltaCentsPerAcre,
  energyPaybackYears,
  hostAgritourism,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  sortWorkOrders,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-enterprise-arbitration]]
const catalog = await loadCatalogBundle();
const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 809 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

describe('enterprise-aware work order arbitration', () => {
  test('enterprise id and domain default from the create input', () => {
    const order = createWorkOrder({
      id: 'WO-ENT',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan,
      createdTick: 0,
      enterpriseId: 'H-001',
      domain: 'livestock',
    });
    expect(order.enterpriseId).toBe('H-001');
    expect(order.domain).toBe('livestock');
    expect(
      createWorkOrder({
        id: 'WO-DEFAULT',
        operation: 'till',
        fieldId: 'F-001',
        acres: 40,
        plan,
        createdTick: 0,
      }).enterpriseId,
    ).toBe('crop');
  });

  test('round-robins equal-priority work across enterprises', () => {
    const make = (
      id: string,
      fieldId: string,
      enterpriseId: string,
      dueDay: number,
      createdTick: number,
    ) =>
      createWorkOrder({
        id,
        operation: 'till',
        fieldId,
        acres: 40,
        plan,
        dueDay,
        createdTick,
        enterpriseId,
      });
    const orders = [
      make('C', 'H-001', 'livestock', 15, 3),
      make('A', 'F-001', 'crop', 10, 1),
      make('D', 'H-001', 'livestock', 30, 4),
      make('B', 'F-001', 'crop', 20, 2),
    ];
    expect(sortWorkOrders(orders).map((order) => order.id)).toEqual([
      'A',
      'C',
      'B',
      'D',
    ]);
  });
});

describe('diversified enterprise signposting', () => {
  test('insurance rejection names the enabling tool and day budgets bind', () => {
    const base = buildStartingState(catalog);
    const summer = { ...base, clock: { ...base.clock, day: 200 } };
    const uninsured = hostAgritourism(summer, 'farm_tours', 30, summer.clock);
    expect(uninsured.ok).toBe(false);
    if (!uninsured.ok) {
      expect(uninsured.code).toBe('INSURANCE_REQUIRED');
      expect(uninsured.data?.['enablingTool']).toBe('enroll_non_crop_policy');
    }
    let state = {
      ...summer,
      programsState: {
        ...summer.programsState,
        applications: [
          ...(summer.programsState?.applications ?? []),
          'noncrop_policy:TEST-LIAB:2000000:0.02:365:1000:2000000:2000000',
        ],
      },
    };
    // F66-4: no private 8h cap; three 20-head tours use the full 10h shared
    // owner-day budget (3.33h each) and the fourth is refused by it.
    for (let count = 0; count < 3; count += 1) {
      const hosted = hostAgritourism(state, 'farm_tours', 20, summer.clock);
      expect(hosted.ok).toBe(true);
      if (hosted.ok) state = hosted.state;
    }
    const overBudget = hostAgritourism(state, 'farm_tours', 20, summer.clock);
    expect(overBudget.ok).toBe(false);
    if (!overBudget.ok) {
      expect(overBudget.code).toBe('CAPACITY_EXCEEDED');
      expect(overBudget.data?.['reason']).toBe('owner_hour_conflict');
    }
  });

  test('no energy sites and undersized herds report actionable codes', () => {
    const base = buildStartingState(catalog);
    const noSites = settleEnergyContracts(base, base.clock);
    expect(noSites.ok).toBe(false);
    if (!noSites.ok) {
      expect(noSites.code).toBe('NO_ENERGY_SITES');
      expect(noSites.data?.['enablingTool']).toBe('convert_field_to_energy');
    }
    const tooSmall = buildDigester(base, base.clock);
    expect(tooSmall.ok).toBe(false);
    if (!tooSmall.ok) {
      expect(tooSmall.code).toBe('SCALE_NOT_MET');
      expect(tooSmall.data?.['requiredHead']).toBe(100);
      expect(tooSmall.data?.['enablingTool']).toBe('buy_livestock');
    }
    expect(energyPaybackYears('solar')).toBe(7.5);
    expect(energyNavDeltaCentsPerAcre('solar')).toBeLessThan(0);
  });

  test('conversion records a decommission payable in NAV', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      'solar',
      rich.clock,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) throw new TypeError('conversion failed');
    const liability = 3_600_000;
    expect(
      accountBalanceCents(converted.state.ledger, 'accounts_payable'),
    ).toBe(liability);
    expect(diversifiedDecommissionLiabilityCents(converted.state)).toBe(
      liability,
    );
    expect(converted.data?.['paybackYears']).toBe(7.5);
  });
});

/** Adds a completed machine-bound harvest order for ancillary-work evidence. */
function withHarvestEvidence(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field for work evidence');
  const machineId = state.machinery.machines[0]?.machineId ?? 'combine_class7';
  return {
    ...state,
    programsState: {
      ...state.programsState,
      funds: state.programsState?.funds ?? {},
    } as FarmState['programsState'],
    workOrders: [
      ...state.workOrders,
      {
        id: 'WO-ANC-EVIDENCE',
        operation: 'harvest',
        fieldId: field.id,
        acres: field.acres,
        enterpriseId: field.id,
        domain: 'crop',
        machineId,
        operatorId: null,
        priority: 0,
        dueDay: null,
        createdTick: state.clock.ticks,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 0,
        startedTick: null,
        lastMachineId: machineId,
        lastProgressHours: 1,
        lastProgressTick: state.clock.ticks,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: { kind: 'harvest_crop', cropId: 'corn' },
      } as unknown as (typeof state.workOrders)[number],
    ],
  };
}

describe('tool-surface regressions', () => {
  test('dominance guard zeroes repeat capped work and raises an alert', async () => {
    const run = await createRun({ seed: 'p1-dominance-guard' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence(run.state),
    });
    const posted = await invokeTool(session, 'post_custom_offer', {
      offerId: 'OFFER-DOMINANCE',
      rateCents: 10_000,
      units: 10,
    });
    expect(posted.code).toBe('OK');
    let totalRecorded = 0;
    for (let attempt = 0; attempt < 3 && totalRecorded < 6_000; attempt++) {
      const call = await invokeTool(session, 'record_ancillary_income', {
        offerId: 'OFFER-DOMINANCE',
      });
      expect(call.code).toBe('OK');
      totalRecorded += (call.data as Record<string, unknown>)[
        'recordedCents'
      ] as number;
    }
    expect(totalRecorded).toBe(6_000);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'ANCILLARY_DOMINANCE',
      ),
    ).toBe(true);
    const cashAfterFirst = session.run.state.finance.cashCents;
    const second = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-DOMINANCE',
    });
    expect(second.code).toBe('OK');
    expect((second.data as Record<string, unknown>)['recordedCents']).toBe(0);
    expect((second.data as Record<string, unknown>)['dominanceBlocked']).toBe(
      true,
    );
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
  });

  test('a tenant can file an acreage report directly', async () => {
    const run = await createRun({ seed: 'p1-acreage-report' });
    const session = createSession(run);
    const filed = await invokeTool(session, 'file_acreage_report', {
      crop: 'corn',
      filedAcres: 20,
    });
    expect(filed.code).toBe('OK');
    expect(
      session.run.state.programsState?.applications.some((entry) =>
        entry.startsWith('acreage_report:0:corn:'),
      ),
    ).toBe(true);
    const again = await invokeTool(session, 'file_acreage_report', {
      crop: 'corn',
      filedAcres: 20,
    });
    expect(again.code).toBe('ALREADY_FILED');
  });

  test('contractor market quotes are read-only and cancellation uses one rate', async () => {
    const run = await createRun({ seed: 'p1-contractor-market' });
    const session = createSession(run);
    const before = session.run.state;
    const market = await invokeTool(session, 'get_contractor_market', {});
    expect(market.code).toBe('OK');
    const data = market.data as {
      quotes: readonly { weeks: readonly unknown[] }[];
      cancellationPct: number;
    };
    expect(data.quotes.length).toBeGreaterThan(0);
    expect(data.quotes[0]?.weeks).toHaveLength(9);
    expect(data.cancellationPct).toBe(CONTRACTOR_CANCELLATION_PCT);
    expect(session.run.state).toBe(before);
    expect(cancellationPenaltyFromCostCents(14_720)).toBe(3_680);
  });

  test('retiring an enterprise clears its assets and records', async () => {
    const run = await createRun({ seed: 'p1-retire-enterprise' });
    const session = createSession(run);
    const retired = await invokeTool(session, 'retire_enterprise', {
      enterpriseId: 'livestock',
    });
    expect(retired.code).toBe('OK');
    expect(session.run.state.livestock).toHaveLength(0);
    const missing = await invokeTool(session, 'retire_enterprise', {
      enterpriseId: 'digester',
    });
    expect(missing.code).toBe('NOT_FOUND');
  });

  test('community renegotiation records a decision', async () => {
    const run = await createRun({ seed: 'p1-renegotiation-record' });
    const session = createSession(run);
    const result = await invokeTool(session, 'negotiate_lease', {
      leaseId: session.run.state.leases?.agreements[0]?.leaseId ?? '',
    });
    expect(['OK', 'RENEGOTIATION_REFUSED']).toContain(result.code);
    const requests = session.run.state.landAuctions?.renegotiations ?? [];
    expect(requests.length).toBe(1);
    expect(requests[0]?.status).toBe('pending');
    // The community request only becomes a decision once the landlord answers.
    const decided = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: requests[0]?.id ?? '',
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect(
      session.run.state.landAuctions?.renegotiations?.[0]?.status,
    ).not.toBe('pending');
  });
});
