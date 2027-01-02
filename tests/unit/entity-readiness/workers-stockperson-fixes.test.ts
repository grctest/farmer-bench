/** Regressions for the stockperson entity-readiness findings (STK-01..STK-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CARE_TASK_SPECS } from '../../../src/farmbench/engine/care.ts';
import { activateHerdWorkOrder } from '../../../src/farmbench/engine/herd-work.ts';
import { isRationProduct } from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceStandingDuties,
  runDutyRound,
  setStandingDuty,
  setWorkerSpecialty,
} from '../../../src/farmbench/engine/workforce.ts';
import { ALL_MANAGE_LIVESTOCK_ACTIONS } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-stockperson]]
const catalog = await loadCatalogBundle();
const SEED = 'workers-stockperson-fixes';
const WORKER = 'W-SP';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function base(workerId = WORKER): FarmState {
  const start = buildStartingState(catalog);
  return {
    ...start,
    labour: {
      workers: [
        {
          id: workerId,
          role: 'livestock',
          skill: 1,
          hourlyWageCents: 2000,
          shiftHours: 8,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
        },
      ],
      wagesPayableCents: 0,
    },
    workerSeams: [{ workerId, noShowProb: 0 }],
  };
}

function stockhand(
  options: {
    readonly skill?: number;
    readonly certs?: readonly string[];
    readonly ppe?: readonly string[];
    readonly workerId?: string;
    readonly specialty?: string;
  } = {},
): FarmState {
  const workerId = options.workerId ?? WORKER;
  const specialized =
    options.specialty === undefined
      ? { ok: true as const, state: base(workerId) }
      : setWorkerSpecialty(base(workerId), workerId, options.specialty);
  if (!specialized.ok) throw new TypeError('specialty assignment failed');
  const certs = options.certs ?? [];
  const ppe = options.ppe ?? [];
  return {
    ...specialized.state,
    labour: {
      ...(specialized.state.labour ?? { workers: [], wagesPayableCents: 0 }),
      workers: (specialized.state.labour?.workers ?? []).map((worker) =>
        worker.id === workerId
          ? {
              ...worker,
              skill: options.skill ?? worker.skill,
              certifications: [...certs],
            }
          : worker,
      ),
    },
    ...(ppe.length === 0
      ? {}
      : {
          extendedSystems: {
            ...specialized.state.extendedSystems,
            labourCompliance: {
              filings: [],
              ppe: ppe.map((ppeId) => ({ ppeId, quantity: 1 })),
            },
          },
        }),
  };
}

function firstHerdId(state: FarmState): string {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('missing herd');
  return herd.id;
}

function dueTomorrow(state: FarmState): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: state.clock.day + 2 },
  };
}

function withRationKg(state: FarmState, quantity: number): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter(
        (lot) => !(lot.unit === 'kg' && isRationProduct(lot.productId)),
      ),
      {
        id: 'L-STK-RATION',
        productId: 'hay',
        quantity,
        unit: 'kg',
        valueCents: Math.round(quantity * 30),
      },
    ],
  };
}

function withoutRation(state: FarmState): FarmState {
  return {
    ...state,
    inventory: state.inventory.filter(
      (lot) => !(lot.unit === 'kg' && isRationProduct(lot.productId)),
    ),
  };
}

describe('STK-04 a Night duty whose prerequisite fails is never mis-stamped', () => {
  test('feed without a ration lot records no_show, no stamp and a structured tool', () => {
    const state = stockhand({ specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'feed',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const empty = withoutRation(booked.state);
    const herdBefore = empty.livestock.find((herd) => herd.id === herdId);
    const next = advanceStandingDuties(dueTomorrow(empty), SEED);
    const duty = next.extendedSystems?.standingDuties?.duties[0];
    expect(duty?.lastDoneDay).toBe(booked.state.clock.day);
    expect(
      next.extendedSystems?.standingDuties?.completions.some(
        (entry) => entry.status === 'no_show',
      ),
    ).toBe(true);
    const notice = next.notices.find(
      (entry) => entry.code === 'DUTY_UNAVAILABLE',
    );
    expect(notice?.enablingTool).toBe('order_input');
    expect(
      next.livestock.find((herd) => herd.id === herdId)?.care?.lastFedDay,
    ).toBe(herdBefore?.care?.lastFedDay);
    expect(
      next.ledger.postings.length,
    ).toBe(empty.ledger.postings.length);
  });

  test('the same roster succeeds once a ration lot covers the deficit', () => {
    const state = stockhand({ specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'feed',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const next = advanceStandingDuties(
      dueTomorrow(withRationKg(booked.state, 5000)),
      SEED,
    );
    const duty = next.extendedSystems?.standingDuties?.duties[0];
    expect(duty?.lastDoneDay).toBe(dueTomorrow(booked.state).clock.day);
    expect(
      next.livestock.find((herd) => herd.id === herdId)?.care?.lastFedDay,
    ).toBe(dueTomorrow(booked.state).clock.day);
  });
});

describe('STK-01 a Night duty settles the care cost once and gates on cash', () => {
  test('deworm posts one veterinary debit and clears the care stamp', () => {
    const state = stockhand({ specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'deworm',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const cost = CARE_TASK_SPECS.deworm.costCents;
    const cashBefore = booked.state.finance.cashCents;
    const postingsBefore = booked.state.ledger.postings.length;
    const next = advanceStandingDuties(dueTomorrow(booked.state), SEED);
    const added = next.ledger.postings.slice(postingsBefore);
    expect(
      added.some((posting) =>
        posting.entries.some(
          (entry) =>
            entry.accountId === 'veterinary' &&
            entry.direction === 'debit' &&
            entry.amountCents === cost,
        ),
      ),
    ).toBe(true);
    expect(next.finance.cashCents).toBe(cashBefore - cost);
    const again = advanceStandingDuties(next, SEED);
    expect(again.ledger.postings.length).toBe(next.ledger.postings.length);
  });
});

describe('STK-02 manage_livestock health actions are stockperson-gated', () => {
  test('a plain hand named as operator is refused before any mutation', () => {
    const state = stockhand({ specialty: 'milker' });
    const herdId = firstHerdId(state);
    const refused = invoke('manage_livestock', state, {
      action: 'drench',
      herdId,
      product: 'wormer',
      operatorId: WORKER,
    });
    expect(refused.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(dataOf(refused)['enablingTool']).toBe('manage_workforce');
    expect(refused.state).toBe(state);
  });

  test('a stocked stockperson runs the same action', () => {
    const state = stockhand({ specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const result = invoke('manage_livestock', state, {
      action: 'fec_test',
      herdId,
      operatorId: WORKER,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['fecEpg']).toBeGreaterThanOrEqual(0);
  });
});

describe('STK-03 manage_herd_work resolves the bound work-order operator', () => {
  function boundOrder(state: FarmState, operatorId: string): FarmState {
    const scheduled = invoke('manage_herd_work', state, {
      action: 'schedule',
      herdId: 'H-001',
      kind: 'drench',
    });
    expect(scheduled.code).toBe('OK');
    const orderId = dataOf(scheduled)['workOrderId'];
    expect(typeof orderId).toBe('string');
    const activated = activateHerdWorkOrder(
      scheduled.state,
      orderId as string,
      operatorId,
    );
    expect(activated.ok).toBe(true);
    if (!activated.ok) throw new TypeError('activation failed');
    return {
      ...activated.state,
      livestock: activated.state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              parasiteProgramme: {
                ...(herd.parasiteProgramme ?? {}),
                fecEpg: 500,
                lastFecYearIndex: activated.state.clock.yearIndex,
                lastFecDay: activated.state.clock.day,
              },
            }
          : herd,
      ),
    };
  }

  test('a plain hand bound to the muster is refused with or without operatorId', () => {
    const state = boundOrder(stockhand({ specialty: 'milker' }), WORKER);
    const session = state.extendedSystems?.herdWork?.sessions[0];
    expect(session).toBeDefined();
    const implicit = invoke('manage_herd_work', state, {
      action: 'drench',
      sessionId: session?.id,
      product: 'wormer',
    });
    expect(implicit.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(dataOf(implicit)['enablingTool']).toBe('manage_workforce');
    const explicit = invoke('manage_herd_work', state, {
      action: 'drench',
      sessionId: session?.id,
      product: 'wormer',
      operatorId: WORKER,
    });
    expect(explicit.code).toBe('OPERATOR_NOT_QUALIFIED');
  });

  test('a stockperson bound to the muster completes the drench', () => {
    const state = boundOrder(stockhand({ specialty: 'stockperson' }), WORKER);
    const session = state.extendedSystems?.herdWork?.sessions[0];
    const result = invoke('manage_herd_work', state, {
      action: 'drench',
      sessionId: session?.id,
      product: 'wormer',
    });
    expect(result.code).toBe('OK');
  });
});

describe('STK-05 the direct drench path shares the mustered settlement', () => {
  test('a direct drench clears fecEpg, stamps deworm care and moves resistance', () => {
    const state = stockhand({ specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const primed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: { [herdId]: 0.5 },
          lastDrenchProduct: {},
          directChores: {},
          fridgeTempC: 3,
          fridgeExcursions: 0,
        },
      },
      livestock: state.livestock.map((herd) =>
        herd.id === herdId
          ? {
              ...herd,
              parasiteProgramme: {
                ...(herd.parasiteProgramme ?? {}),
                fecEpg: 500,
                lastFecYearIndex: state.clock.yearIndex,
                lastFecDay: state.clock.day,
              },
            }
          : herd,
      ),
    };
    const result = invoke('manage_livestock', primed, {
      action: 'drench',
      herdId,
      product: 'wormer',
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find((entry) => entry.id === herdId);
    expect(herd?.parasiteProgramme?.fecEpg).toBe(0);
    expect(
      herd?.care?.recentTasks.some((record) => record.task === 'deworm'),
    ).toBe(true);
    expect(
      result.state.extendedSystems?.herdWork?.drenchResistance?.[herdId],
    ).toBeLessThan(0.5);
    expect(dataOf(result)['withdrawalTicks']).toBe(48);
  });
});

describe('STK-06 stock care outcomes are skill-scaled', () => {
  function dewormDelta(skill: number): number {
    const state = stockhand({ skill, specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'deworm',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const primed: FarmState = {
      ...booked.state,
      livestock: booked.state.livestock.map((herd) =>
        herd.id === herdId ? { ...herd, healthPct: 50 } : herd,
      ),
    };
    const next = runDutyRound(
      primed,
      booked.data?.['id'] as string,
      WORKER,
      primed.clock,
    );
    if (!next.ok) throw new TypeError(`round failed: ${next.code}`);
    const herd = next.state.livestock.find((entry) => entry.id === herdId);
    return (herd?.healthPct ?? 50) - 50;
  }

  test('a stronger stockperson yields a larger care delta', () => {
    const low = dewormDelta(0.5);
    const high = dewormDelta(1);
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low);
  });
});

describe('STK-07 quarantine checks are a recorded stockperson chore', () => {
  test('husbandry_task quarantine_check stamps the inspection ledger', () => {
    const state = stockhand({ specialty: 'stockperson' });
    const herdId = firstHerdId(state);
    const result = invoke('husbandry_task', state, {
      herdId,
      task: 'quarantine_check',
      operatorId: WORKER,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find((entry) => entry.id === herdId);
    expect(
      herd?.care?.recentTasks.some((record) => record.task === 'quarantine_check'),
    ).toBe(true);
    expect(herd?.care?.lastInspectionDay).toBe(state.clock.day);
  });
});

describe('STK-08 Night duty hours respect the 1.5x daily shift cap', () => {
  test('a hand cannot stack duties past the shift cap in one Night', () => {
    let state = stockhand({
      specialty: 'stockperson',
      certs: ['vet_assistant', 'livestock_safety'],
      ppe: ['gloves'],
    });
    state = {
      ...state,
      labour: {
        ...(state.labour as NonNullable<FarmState['labour']>),
        workers: (state.labour?.workers ?? []).map((worker) => ({
          ...worker,
          shiftHours: 2,
        })),
      },
    };
    const herdId = firstHerdId(state);
    for (const task of ['vaccinate', 'deworm', 'vet'] as const) {
      const booked = setStandingDuty(
        state,
        task,
        [WORKER],
        1,
        state.clock,
        herdId,
      );
      if (!booked.ok) throw new TypeError(`booking ${task} failed`);
      state = booked.state;
    }
    const next = advanceStandingDuties(dueTomorrow(state), SEED);
    const stamped = next.extendedSystems?.standingDuties?.completions ?? [];
    const accrued = stamped
      .filter((entry) => entry.status !== 'no_show')
      .reduce((sum, entry) => {
        const duty = next.extendedSystems?.standingDuties?.duties.find(
          (candidate) => candidate.id === entry.dutyId,
        );
        return sum + (duty === undefined ? 0 : CARE_TASK_SPECS[duty.task].hours);
      }, 0);
    expect(accrued).toBeLessThanOrEqual(3);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'DUTY_UNAVAILABLE' &&
          (notice.message ?? '').includes('OPERATOR_EXHAUSTED'),
      ),
    ).toBe(true);
    expect(
      next.extendedSystems?.standingDuties?.duties.some(
        (duty) => duty.lastDoneDay === dueTomorrow(state).clock.day,
      ),
    ).toBe(true);
  });
});

describe('STK-09 published manage_livestock action vocabulary is current', () => {
  test('the plugin action list carries the parasite actions', () => {
    expect(ALL_MANAGE_LIVESTOCK_ACTIONS).toContain('fec_test');
    expect(ALL_MANAGE_LIVESTOCK_ACTIONS).toContain('drench');
  });
});

describe('STK-11 care tasks require their PPE stock', () => {
  test('dispose without gloves is refused before the roster binds', () => {
    const state = stockhand({
      specialty: 'stockperson',
      certs: ['livestock_safety'],
    });
    const herdId = firstHerdId(state);
    const refused = setStandingDuty(
      state,
      'dispose',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('PPE_REQUIRED');
  });
});
