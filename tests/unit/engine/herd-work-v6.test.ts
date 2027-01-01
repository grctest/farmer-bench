/** Agent-readiness v6 regressions for herd-work-day-farmer. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type HerdWorkState,
  herdWorkAlerts,
  herdWorkFor,
  herdWorkGuidance,
  runDrenchDecision,
  runWeighSession,
  scheduleHerdWorkDay,
  vaccineEfficacy,
} from '../../../src/farmbench/engine/herd-work.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { DEFAULT_CULL_WEIGHT_KG } from '../../../src/farmbench/engine/livestock-breeding.ts';
import { parasiteLoadForHerd } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { herdWelfare } from '../../../src/farmbench/engine/livestock-welfare.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-engine#Herd-work days]]
const SEED = 'herd-work-v6';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withHerdWork(
  state: FarmState,
  overrides: Partial<HerdWorkState>,
): FarmState {
  const current = state.extendedSystems?.herdWork ?? {
    sessions: [],
    drenchResistance: {},
    lastDrenchProduct: {},
    directChores: {},
    fridgeTempC: 4,
    fridgeExcursions: 0,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      herdWork: { ...current, ...overrides },
    },
  };
}

function firstHerd(state: FarmState) {
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('missing herd');
  return herd;
}

function weighSession(state: FarmState, sessionId: string, herdId = 'H-001') {
  return {
    id: sessionId,
    herdId,
    kind: 'weigh' as const,
    scheduledYearIndex: state.clock.yearIndex,
    scheduledDay: state.clock.day,
    costCents: 1_500,
    complete: false,
  };
}

describe('HWD-01 NOT_YET_DUE is a domain rejection', () => {
  test('the code is registered and early completion stays a rejection', () => {
    expect(isKnownToolCode('NOT_YET_DUE')).toBe(true);
    const state = base();
    const future = state.clock.day + 2;
    const booked = scheduleHerdWorkDay(
      state,
      'H-001',
      'weigh',
      future,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const result = invoke('manage_herd_work', booked.state, {
      action: 'weigh',
      sessionId: booked.data.id,
    });
    expect(result.code).toBe('NOT_YET_DUE');
    expect(result.state).toBe(booked.state);
  });
});

describe('HWD-02 completion reports the posted session cost', () => {
  test('weigh payload carries session cost, overtime and total', () => {
    const state = base();
    const booked = scheduleHerdWorkDay(
      state,
      'H-001',
      'weigh',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const result = invoke('manage_herd_work', booked.state, {
      action: 'weigh',
      sessionId: booked.data.id,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['sessionCostCents']).toBe(1_500);
    expect(data['overtimeCents']).toBe(0);
    expect(data['costCents']).toBe(1_500);
    const posting = result.state.ledger.postings.find(
      (entry) => entry.onceKey === `herdwork:${String(booked.data.id)}`,
    );
    expect(
      posting?.entries.find((e) => e.accountId === 'labor')?.amountCents,
    ).toBe(data['sessionCostCents']);
  });
});

describe('HWD-03 vaccine cold chain is recoverable', () => {
  test('restocking clears excursions after power returns', () => {
    const state = withHerdWork(base(), {
      fridgeExcursions: 3,
      fridgeTempC: 4,
    });
    expect(vaccineEfficacy(state)).toBe(0.7);
    const result = invoke('manage_herd_work', state, {
      action: 'restock_vaccine',
    });
    expect(result.code).toBe('OK');
    expect(herdWorkFor(result.state).fridgeExcursions).toBe(0);
    expect(vaccineEfficacy(result.state)).toBe(1);
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });

  test('restock refuses without power and leaves state unchanged', () => {
    const state = withHerdWork(base(), {
      fridgeExcursions: 3,
      fridgeTempC: 4,
    });
    const dark: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
        },
      },
    };
    const result = invoke('manage_herd_work', dark, {
      action: 'restock_vaccine',
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(herdWorkFor(result.state).fridgeExcursions).toBe(3);
    expect(vaccineEfficacy(result.state)).toBe(0.7);
  });

  test('status publishes the recovery action', () => {
    const state = withHerdWork(base(), {
      fridgeExcursions: 2,
      fridgeTempC: 4,
    });
    const status = invoke('manage_herd_work', state, { action: 'status' });
    const recovery = dataOf(status)['vaccineRecovery'] as
      | { action?: string; eligible?: boolean }
      | undefined;
    expect(recovery?.action).toBe('restock_vaccine');
    expect(recovery?.eligible).toBe(true);
    expect(
      herdWorkAlerts(state).some(
        (alert) => alert.id === 'herdwork:vaccine-restock',
      ),
    ).toBe(true);
  });
});

describe('HWD-04 drench has an economic expression on the opening farm', () => {
  test('a layer flock can be drenched and the FEC burden is cleared', () => {
    const opening = base();
    const herd = opening.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const state: FarmState = {
      ...opening,
      livestock: [
        {
          ...herd,
          parasiteProgramme: {
            fecEpg: 900,
            lastFecYearIndex: opening.clock.yearIndex,
            lastFecDay: opening.clock.day,
          },
        },
        ...opening.livestock.slice(1),
      ],
    };
    const before = parasiteLoadForHerd(state, firstHerd(state));
    expect(before.load).toBeGreaterThan(0);
    expect(before.intakeFactor).toBeLessThan(1);
    const booked = scheduleHerdWorkDay(
      state,
      'H-001',
      'drench',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const result = runDrenchDecision(
      booked.state,
      booked.data.id,
      'wormer',
      900,
      0,
      state.clock,
      SEED,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data['burdenCleared']).toBe(true);
    const afterHerd = firstHerd(result.state);
    expect(afterHerd.parasiteProgramme?.fecEpg).toBe(0);
    const after = parasiteLoadForHerd(result.state, afterHerd);
    expect(after.load).toBe(0);
    expect(after.intakeFactor).toBe(1);
  });

  test('a targeted drench also clears the standing paddock load', () => {
    const opening = base();
    const herd = firstHerd(opening);
    const state: FarmState = {
      ...opening,
      paddocks: [
        {
          id: 'P-1',
          acres: 10,
          forageKgHa: 800,
          forageCeilingKgHa: 1_000,
          forageCeilingMaxKgHa: 1_000,
          restDays: 0,
          residualCm: 10,
          parasiteLoad: 0.6,
          fenceOk: true,
          waterHeated: true,
        },
      ],
      livestock: [
        {
          ...herd,
          paddockId: 'P-1',
          parasiteProgramme: {
            fecEpg: 900,
            lastFecYearIndex: opening.clock.yearIndex,
            lastFecDay: opening.clock.day,
          },
        },
        ...opening.livestock.slice(1),
      ],
    };
    const before = parasiteLoadForHerd(state, firstHerd(state));
    expect(before.paddockId).toBe('P-1');
    expect(before.load).toBe(0.6);
    const booked = scheduleHerdWorkDay(
      state,
      'H-001',
      'drench',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const result = runDrenchDecision(
      booked.state,
      booked.data.id,
      'wormer',
      900,
      0,
      state.clock,
      SEED,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const after = parasiteLoadForHerd(result.state, firstHerd(result.state));
    expect(after.paddockId).toBe('P-1');
    expect(after.load).toBeLessThan(before.load);
    expect(after.intakeFactor).toBeGreaterThan(before.intakeFactor);
  });
});

describe('HWD-06 task alias validates for schedule', () => {
  test('task is accepted in place of kind', () => {
    const tool = findTool('manage_herd_work');
    if (tool === undefined) throw new Error('missing manage_herd_work');
    const args = {
      action: 'schedule',
      herdId: 'H-001',
      task: 'weigh',
    };
    expect(validateToolArgs(tool, args).ok).toBe(true);
    expect(
      validateToolArgs(tool, { action: 'schedule', herdId: 'H-001' }).ok,
    ).toBe(false);
    const result = invoke('manage_herd_work', base(), args);
    expect(result.code).toBe('OK');
    const bad = invoke('manage_herd_work', base(), {
      action: 'schedule',
      herdId: 'H-001',
      task: 'wizard',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });
});

describe('HWD-07 weigh baseline and daytime BCS append', () => {
  test('guardian dog has a published species baseline', () => {
    expect(typeof DEFAULT_CULL_WEIGHT_KG['guardian_dog']).toBe('number');
    const opening = base();
    const first = firstHerd(opening);
    const state: FarmState = {
      ...opening,
      livestock: [
        {
          ...first,
          speciesId: 'guardian_dog',
          avgWeightKg: undefined,
        },
        ...opening.livestock.slice(1),
      ],
    };
    const session = weighSession(state, 'S-DOG-1');
    const booked = withHerdWork(state, { sessions: [session] });
    const result = runWeighSession(booked, 'S-DOG-1', SEED);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const reading = Number(result.data['avgWeightKg']);
    expect(reading).toBeGreaterThan(20);
    expect(reading).toBeLessThan(30);
  });

  test('a daytime muster appends at most one BCS observation per day', () => {
    const opening = base();
    const first = firstHerd(opening);
    const state: FarmState = {
      ...opening,
      livestock: [
        { ...first, conditionScore: 3, conditionScoreHistory: [3] },
        ...opening.livestock.slice(1),
      ],
    };
    const sessions = [weighSession(state, 'S-W1'), weighSession(state, 'S-W2')];
    const booked = withHerdWork(state, { sessions });
    const one = runWeighSession(booked, 'S-W1', SEED);
    if (!one.ok) throw new Error('first weigh failed');
    expect(firstHerd(one.state).conditionScoreHistory?.length).toBe(2);
    const two = runWeighSession(one.state, 'S-W2', SEED);
    if (!two.ok) throw new Error('second weigh failed');
    expect(firstHerd(two.state).conditionScoreHistory?.length).toBe(2);
    expect(runWeighSession(two.state, 'S-W2', SEED).ok).toBe(false);
  });
});

describe('HWD-08 status and observation name the next enabling tool', () => {
  test('fresh farm status points at schedule', () => {
    const status = invoke('manage_herd_work', base(), { action: 'status' });
    const data = dataOf(status);
    expect(data['nextSession']).toBeNull();
    expect(data['enablingTool']).toBe('manage_herd_work');
    expect(data['nextAction']).toBe('schedule');
    const observation = buildObservation(base());
    const view = (
      observation.v6 as
        | { herdWork?: { enablingTool?: string; nextAction?: string } }
        | undefined
    )?.herdWork;
    expect(view?.enablingTool).toBe('manage_herd_work');
    expect(view?.nextAction).toBe('schedule');
  });

  test('a pending drench without a FEC names the diagnostic tool', () => {
    const state = withHerdWork(base(), {
      sessions: [
        {
          id: 'S-DRENCH-1',
          herdId: 'H-001',
          kind: 'drench',
          scheduledYearIndex: 0,
          scheduledDay: 1,
          costCents: 2_000,
          complete: false,
        },
      ],
    });
    const status = invoke('manage_herd_work', state, { action: 'status' });
    expect(dataOf(status)['fecEnablingTool']).toBe('run_herd_diagnostic');
    expect(herdWorkGuidance(state).fecEnablingTool).toBe('run_herd_diagnostic');
  });
});

describe('HWD-09 body condition reaches welfare', () => {
  test('a score-3 herd matches the neutral default and extremes move the band', () => {
    const state = base();
    const herd = firstHerd(state);
    const neutral = herdWelfare(state, { ...herd, conditionScore: undefined });
    const score3 = herdWelfare(state, { ...herd, conditionScore: 3 });
    const thin = herdWelfare(state, { ...herd, conditionScore: 1 });
    const fat = herdWelfare(state, { ...herd, conditionScore: 5 });
    expect(score3.score).toBe(neutral.score);
    expect(thin.score).toBeLessThan(score3.score);
    expect(fat.score).toBeGreaterThan(score3.score);
    expect(thin.bodyConditionScore).toBe(0);
    expect(score3.bodyConditionScore).toBe(50);
    expect(fat.bodyConditionScore).toBe(100);
  });
});

describe('HWD-10 stale FEC raises an alert', () => {
  test('an old FEC with a pending drench names the diagnostic', () => {
    const opening = base();
    const herd = firstHerd(opening);
    const withDrench = withHerdWork(
      {
        ...opening,
        livestock: [
          {
            ...herd,
            parasiteProgramme: {
              fecEpg: 800,
              lastFecYearIndex: opening.clock.yearIndex - 1,
              lastFecDay: 1,
            },
          },
          ...opening.livestock.slice(1),
        ],
      },
      {
        sessions: [
          {
            id: 'S-DRENCH-STALE',
            herdId: 'H-001',
            kind: 'drench',
            scheduledYearIndex: opening.clock.yearIndex,
            scheduledDay: opening.clock.day,
            costCents: 2_000,
            complete: false,
          },
        ],
      },
    );
    const alerts = herdWorkAlerts(withDrench);
    const stale = alerts.find(
      (alert) => alert.id === 'herdwork:fec-stale:H-001',
    );
    expect(stale?.enablingTool).toBe('run_herd_diagnostic');
  });

  test('a fresh FEC or absent FEC raises no stale alert', () => {
    const opening = base();
    const herd = firstHerd(opening);
    const fresh = withHerdWork(
      {
        ...opening,
        livestock: [
          {
            ...herd,
            parasiteProgramme: {
              fecEpg: 800,
              lastFecYearIndex: opening.clock.yearIndex,
              lastFecDay: opening.clock.day,
            },
          },
          ...opening.livestock.slice(1),
        ],
      },
      {
        sessions: [
          {
            id: 'S-DRENCH-FRESH',
            herdId: 'H-001',
            kind: 'drench',
            scheduledYearIndex: opening.clock.yearIndex,
            scheduledDay: opening.clock.day,
            costCents: 2_000,
            complete: false,
          },
        ],
      },
    );
    expect(
      herdWorkAlerts(fresh).some((alert) =>
        alert.id.startsWith('herdwork:fec-stale:'),
      ),
    ).toBe(false);
    const noFec = withHerdWork(opening, {
      sessions: fresh.extendedSystems?.herdWork?.sessions ?? [],
    });
    expect(
      herdWorkAlerts(noFec).some((alert) =>
        alert.id.startsWith('herdwork:fec-stale:'),
      ),
    ).toBe(false);
  });
});

describe('HWD-11 completion accrues a shortfall instead of overdrafting cash', () => {
  test('a drained account posts the session cost to accounts payable', () => {
    const opening = base();
    const booked = scheduleHerdWorkDay(
      opening,
      'H-001',
      'weigh',
      opening.clock.day,
      opening.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const cash = accountBalanceCents(booked.state.ledger, 'cash');
    const drainedLedger = postLedgerEntry(
      booked.state.ledger,
      booked.state.clock,
      'drain cash',
      [
        { accountId: 'fuel', direction: 'debit', amountCents: cash },
        { accountId: 'cash', direction: 'credit', amountCents: cash },
      ],
    );
    const drained: FarmState = {
      ...booked.state,
      ledger: drainedLedger,
      finance: {
        ...booked.state.finance,
        cashCents: accountBalanceCents(drainedLedger, 'cash'),
      },
    };
    const apBefore = accountBalanceCents(drained.ledger, 'accounts_payable');
    const result = invoke('manage_herd_work', drained, {
      action: 'weigh',
      sessionId: booked.data.id,
    });
    expect(result.code).toBe('OK');
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(0);
    expect(
      accountBalanceCents(result.state.ledger, 'accounts_payable') - apBefore,
    ).toBe(1_500);
  });
});

describe('HWD-12 observation keeps workOrderId', () => {
  test('a booked session exposes its work order id', () => {
    const state = base();
    const booked = scheduleHerdWorkDay(
      state,
      'H-001',
      'weigh',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const status = invoke('manage_herd_work', booked.state, {
      action: 'status',
    });
    const statusWorkOrder = (
      dataOf(status)['sessions'] as
        | { id?: string; workOrderId?: string }[]
        | undefined
    )?.[0]?.workOrderId;
    const observation = buildObservation(booked.state);
    const view = (
      observation.v6 as
        | { herdWork?: { sessions?: { workOrderId?: string }[] } }
        | undefined
    )?.herdWork;
    expect(view?.sessions?.[0]?.workOrderId).toBe(statusWorkOrder);
    expect(typeof statusWorkOrder).toBe('string');

    const legacy = withHerdWork(booked.state, {
      sessions: [
        {
          id: 'S-LEGACY',
          herdId: 'H-001',
          kind: 'weigh',
          scheduledYearIndex: state.clock.yearIndex,
          scheduledDay: state.clock.day,
          costCents: 1_500,
          complete: false,
        },
      ],
    });
    const legacyView = (
      buildObservation(legacy).v6 as
        | { herdWork?: { sessions?: Record<string, unknown>[] } }
        | undefined
    )?.herdWork;
    expect(legacyView?.sessions?.[0]).not.toHaveProperty('workOrderId');
  });
});
