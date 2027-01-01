/** Focused regressions for the agent-readiness-v2 wave-H fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { recordFarmPlan } from '../../src/farmbench/engine/farm-plan.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { visibleProfitOpportunities } from '../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../src/farmbench/engine/scheduler/capacity.ts';
import { createSchedulerSystem } from '../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  DRIVER_BANDS,
  LIFECYCLE_DRIVERS,
  runLifecycleDriver,
} from '../../src/farmbench/runner/lifecycle-drivers.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-wave-h]]
const catalog = await loadCatalogBundle();

describe('IE-2 night automation survives carry-over', () => {
  test('an enabled irrigation timer yields its work order and notice', () => {
    const runState = buildStartingState(catalog);
    const state = {
      ...runState,
      clock: { ...runState.clock, phase: 'night' as const, day: 2 },
      automation: {
        rules: [
          {
            id: 'AUTO-IRR',
            kind: 'irrigation_timer' as const,
            enabled: true,
            fieldId: 'F-001',
            triggerPct: 100,
            amount: 6,
          },
        ],
      },
    } as unknown as FarmState;
    const system = createSchedulerSystem({
      resources: capacityResourcesForState(state),
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'ie2',
    });
    expect(
      next.workOrders.some((order) => order.id.startsWith('WO-AUTO-AUTO-IRR')),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'AUTOMATION_EXECUTED'),
    ).toBe(true);
  });
});

describe('opportunity rotation and named levers', () => {
  test('newly active apiary beats the static catalog prefix', () => {
    const base = buildStartingState(catalog);
    const before = buildObservation(base).opportunities ?? [];
    const withApiary = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 90,
            population: 5000,
            honeyKg: 0,
            miteLevel: 1,
          },
          valueCents: 100_000,
        },
      ],
    };
    const after = buildObservation(withApiary).opportunities ?? [];
    expect(after.map((item) => item.tool)).toContain('manage_bees');
    expect(after.map((item) => item.tool)).not.toEqual(
      before.map((item) => item.tool),
    );
  });

  test('bootstrap, risk, co-op and custom levers are published', () => {
    const state = buildStartingState(catalog);
    const tools = visibleProfitOpportunities(state).map((item) => item.tool);
    for (const name of [
      'buy_livestock',
      'hire_worker',
      'buy_land',
      'buy_machine',
      'enroll_insurance',
      'enroll_non_crop_policy',
      'sign_marketing_contract',
      'quote_custom_job',
    ]) {
      expect(tools).toContain(name);
    }
    // The pond lever is withheld while the seed field is leased; once an owned
    // free field and the full-field capital exist it is advertised.
    expect(tools).not.toContain('build_fish_pond');
    const owned = {
      ...state,
      land: {
        ...state.land,
        parcels: state.land.parcels.map((parcel) => ({
          ...parcel,
          tenure: 'owned' as const,
        })),
      },
      finance: { ...state.finance, cashCents: 100_000_000 },
    } as FarmState;
    expect(
      visibleProfitOpportunities(owned).map((item) => item.tool),
    ).toContain('build_fish_pond');
  });

  test('a harvested barley lot exposes the specialty lever', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-WO-1',
          productId: 'barley',
          quantity: 100,
          unit: 'bu',
          valueCents: 40_000,
          grade: 'malting',
        },
      ],
    };
    expect(
      visibleProfitOpportunities(state).some(
        (item) => item.tool === 'settle_specialty_contract',
      ),
    ).toBe(true);
  });
});

describe('farm-plan amendment', () => {
  test('an amendment supersedes the original and variance honours planId', () => {
    const state = buildStartingState(catalog);
    const first = recordFarmPlan(
      state,
      {
        plannedRevenueCents: 100_000,
        plannedExpenseCents: 50_000,
        capitalIntentCents: 0,
      },
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const duplicate = recordFarmPlan(
      first.state,
      {
        plannedRevenueCents: 100_000,
        plannedExpenseCents: 50_000,
        capitalIntentCents: 0,
      },
      state.clock,
    );
    expect(duplicate.ok).toBe(false);
    const amended = recordFarmPlan(
      first.state,
      {
        plannedRevenueCents: 200_000,
        plannedExpenseCents: 60_000,
        capitalIntentCents: 0,
        amend: true,
      },
      state.clock,
    );
    expect(amended.ok).toBe(true);
    if (!amended.ok) return;
    expect(amended.data.plan.supersedes).toBe(first.data.plan.id);
    expect(amended.data.plan.revision).toBe(1);
    const plans = amended.state.extendedSystems?.farmPlan?.plans ?? [];
    expect(plans).toHaveLength(2);
    const tool = findTool('get_farm_plan_variance');
    if (tool === undefined) throw new Error('variance tool missing');
    const result = tool.invoke(amended.state, { planId: first.data.plan.id });
    expect(result.data).toMatchObject({ plan: { id: first.data.plan.id } });
  });
});

describe('resume tools', () => {
  test('set_resume_conditions, resume_work_order and get_work_order_resume exist', async () => {
    expect(findTool('set_resume_conditions')).toBeDefined();
    expect(findTool('resume_work_order')).toBeDefined();
    const run = await createRun({ seed: 'wave-h-resume' });
    const session = createSession(run);
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    const id = (proposed.data as { id?: string }).id ?? 'WO-001';
    // Resume gates attach only to a paused order: a queued/proposed order
    // cannot carry stale gates into dispatch.
    const rejected = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: { min_soil_temp: 5 },
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect((rejected.data as { reason?: string }).reason).toBe(
      'order is not paused',
    );
    const pausedState = {
      ...session.run.state,
      workOrders: session.run.state.workOrders.map((order) =>
        order.id === id
          ? { ...order, status: 'paused_weather' as const }
          : order,
      ),
    };
    session.run = { ...session.run, state: pausedState };
    const set = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: { min_soil_temp: 5 },
    });
    expect(set.code).toBe('OK');
    const read = await invokeTool(session, 'get_work_order_resume', {
      workOrderId: id,
    });
    expect(read.code).toBe('OK');
    expect(read.data).toMatchObject({ workOrderId: id });
  });
});

describe('reflection read access', () => {
  test('read-only status tools are available in reflection', async () => {
    const run = await createRun({ seed: 'wave-h-reflection' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });
    expect(session.reflectionPhase).toBe(true);
    const status = await invokeTool(session, 'get_farm_plan_status');
    expect(status.code).toBe('OK');
    const observation = await invokeTool(session, 'get_observation');
    expect(observation.code).toBe('OK');
    expect(session.reflectionRoundsUsed).toBe(0);
  });

  test('undefined args return VALIDATION_ERROR instead of throwing', async () => {
    const run = await createRun({ seed: 'wave-h-undefined' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_worker_performance', {
      workerId: undefined,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('dry-run boundary', () => {
  test('unsupported dry_run is rejected and night previews stay callable', async () => {
    const run = await createRun({ seed: 'wave-h-dryrun' });
    const session = createSession(run);
    const unsupported = await invokeTool(session, 'get_observation', {
      dry_run: true,
    });
    expect(unsupported.code).toBe('VALIDATION_ERROR');
    (session.run as { state: FarmState }).state = {
      ...session.run.state,
      clock: { ...session.run.state.clock, phase: 'night' as const, ticks: 3 },
    };
    const before = session.run.state;
    const night = await invokeTool(session, 'record_spill', {
      material: 'diesel',
      quantity: 5,
      unit: 'L',
      dry_run: true,
    });
    expect(night.code).toBe('OK');
    expect(night.data).toMatchObject({ dryRun: true });
    expect(session.run.state).toBe(before);
    const mutation = await invokeTool(session, 'record_spill', {
      material: 'diesel',
      quantity: 5,
      unit: 'L',
    });
    expect(mutation.code).toBe('PHASE_NOT_ALLOWED');
  });
});

describe('day-end transparency', () => {
  test('end_day outside reflection reports the skipped-day preview', async () => {
    const run = await createRun({ seed: 'wave-h-endday' });
    const session = createSession(run);
    const result = await invokeTool(session, 'advance_one_day');
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      skippedDay: { enablingTool: 'end_phase' },
    });
  });
});

describe('calendar and session seams', () => {
  test('the RMA Dec-10 cutoff is published with an enabling tool', () => {
    const observation = buildObservation(buildStartingState(catalog));
    const deadline = observation.deadlines.find(
      (entry) => entry.kind === 'insurance_claim_cutoff',
    );
    expect(deadline).toMatchObject({ enablingTool: 'report_crop_loss' });
  });

  test('a session seeds the market-rhythm seam', async () => {
    const run = await createRun({ seed: 'wave-h-rhythm' });
    const session = createSession(run);
    expect(session.run.state.extendedSystems?.marketRhythm).toEqual({
      appliedReports: [],
    });
  });
});

describe('new strategy drivers', () => {
  test('driver ids and bands are registered', async () => {
    const ids = LIFECYCLE_DRIVERS.map((driver) => driver.id);
    for (const id of [
      'risk_first_insurance',
      'malting_contract_year',
      'tenant_farmer',
      'custom_hire_year',
      'aquaculture_year',
    ] as const) {
      expect(ids).toContain(id);
      expect(DRIVER_BANDS.some((band) => band.driverId === id)).toBe(true);
    }
    const result = await runLifecycleDriver(
      'aquaculture_year',
      'wave-h-driver',
      2,
    );
    expect(result.driverId).toBe('aquaculture_year');
    expect(result.days).toBe(2);
  });
});

describe('delegation descriptions', () => {
  test('hire-first gating and foreman allowlist are documented', () => {
    const org = findTool('get_org_chart');
    const assign = findTool('assign_report');
    if (org === undefined || assign === undefined) {
      throw new Error('delegation tools missing');
    }
    expect(org.description).toContain('hire_worker');
    expect(org.description).toContain('allowlist');
    expect(assign.description).toContain('hire_worker');
  });
});
