/** Livestock worker entity-readiness regressions (LW-01..LW-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CARE_TASK_SPECS,
  feedReserveDeficitKg,
} from '../../../src/farmbench/engine/care.ts';
import { isRationProduct } from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceStandingDuties,
  CERT_REQUIRED_FOR_CARE_TASK,
  runDutyRound,
  STANDING_DUTY_TASKS,
  setStandingDuty,
  setWorkerSpecialty,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-livestock-worker]]
const catalog = await loadCatalogBundle();
const SEED = 'workers-livestock-worker';
const WORKER = 'W-LW';

const context = { catalog, seed: SEED };

/** Invokes a registered tool the same way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context as never);
}

/** Starting state with one hired livestock hand. */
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

/** Specialized stockperson with the given credentials and glove stock. */
function stockhand(
  options: {
    readonly certs?: readonly string[];
    readonly ppe?: readonly string[];
    readonly workerId?: string;
  } = {},
): FarmState {
  const workerId = options.workerId ?? WORKER;
  const state = base(workerId);
  const specialized = setWorkerSpecialty(state, workerId, 'stockperson');
  if (!specialized.ok) throw new TypeError('stockperson failed');
  const certs = options.certs ?? [];
  const ppe = options.ppe ?? [];
  return {
    ...specialized.state,
    labour: {
      ...(specialized.state.labour ?? { workers: [], wagesPayableCents: 0 }),
      workers: (specialized.state.labour?.workers ?? []).map((worker) =>
        worker.id === workerId
          ? { ...worker, certifications: [...certs] }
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

/** Adds installed working lighting to the farm. */
function withLighting(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      security: {
        controls: [
          {
            id: 'SEC-yard-lighting',
            siteId: 'yard',
            controlId: 'lighting',
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct: 100,
          },
        ],
        alarms: [],
      },
    },
  };
}

/** Replaces any ration lots with one rattion lot of the given kg. */
function withRationKg(state: FarmState, quantity: number): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter(
        (lot) => !(lot.unit === 'kg' && isRationProduct(lot.productId)),
      ),
      {
        id: 'L-TEST-RATION',
        productId: 'hay',
        quantity,
        unit: 'kg',
        valueCents: Math.round(quantity * 30),
      },
    ],
  };
}

/** Empties the herd care ledger and feed reserve so feed tests are deterministic. */
function hungryHerd(state: FarmState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
    })),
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

describe('LW-01 night standing duty cost and cash gate', () => {
  test('a completed vaccinate duty posts one veterinary debit at the published cost', () => {
    const state = stockhand({ certs: ['vet_assistant'], ppe: ['gloves'] });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'vaccinate',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const cashBefore = booked.state.finance.cashCents;
    const postingsBefore = booked.state.ledger.postings.length;
    const next = advanceStandingDuties(dueTomorrow(booked.state), SEED);
    const cost = CARE_TASK_SPECS.vaccinate.costCents;
    const added = next.ledger.postings.slice(postingsBefore);
    const vetPosting = added.find((posting) =>
      posting.entries.some(
        (entry) =>
          entry.accountId === 'veterinary' &&
          entry.direction === 'debit' &&
          entry.amountCents === cost,
      ),
    );
    expect(vetPosting).toBeDefined();
    expect(
      vetPosting?.entries.some(
        (entry) =>
          entry.accountId === 'cash' &&
          entry.direction === 'credit' &&
          entry.amountCents === cost,
      ),
    ).toBe(true);
    expect(next.finance.cashCents).toBe(cashBefore - cost);
    expect(
      next.livestock.find((herd) => herd.id === herdId)?.care?.lastVetDay,
    ).toBe(next.clock.day);
  });

  test('a cash-starved night duty is skipped without ledger, cash or care stamp', () => {
    const state = stockhand({ certs: ['vet_assistant'], ppe: ['gloves'] });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'vaccinate',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const broke: FarmState = {
      ...booked.state,
      finance: { ...booked.state.finance, cashCents: 0 },
    };
    const postingsBefore = broke.ledger.postings.length;
    const herdBeforDay = broke.livestock.find((herd) => herd.id === herdId)
      ?.care?.lastVetDay;
    const next = advanceStandingDuties(dueTomorrow(broke), SEED);
    expect(next.ledger.postings.length).toBe(postingsBefore);
    expect(next.finance.cashCents).toBe(0);
    expect(
      next.livestock.find((herd) => herd.id === herdId)?.care?.lastVetDay,
    ).toBe(herdBeforDay);
    const duty = next.extendedSystems?.standingDuties?.duties[0];
    expect(duty?.lastDoneDay).toBe(booked.state.clock.day);
    const notice = next.notices.find(
      (entry) => entry.code === 'DUTY_UNAVAILABLE',
    );
    expect(notice?.message).toContain('borrow_operating_line');
  });
});

describe('LW-02 certification and PPE gate on care tasks', () => {
  test('vaccinate needs vet_assistant then gloves before the roster is accepted', () => {
    const uncertified = stockhand();
    const herdId = firstHerdId(uncertified);
    const noCert = setStandingDuty(
      uncertified,
      'vaccinate',
      [WORKER],
      1,
      uncertified.clock,
      herdId,
    );
    expect(noCert.ok).toBe(false);
    if (!noCert.ok) expect(noCert.code).toBe('CERT_REQUIRED');

    const certified = stockhand({ certs: ['vet_assistant'] });
    const noPpe = setStandingDuty(
      certified,
      'vaccinate',
      [WORKER],
      1,
      certified.clock,
      herdId,
    );
    expect(noPpe.ok).toBe(false);
    if (!noPpe.ok) {
      expect(noPpe.code).toBe('PPE_REQUIRED');
      expect(noPpe.data?.enablingTool).toBe('buy_ppe');
    }

    const ready = stockhand({ certs: ['vet_assistant'], ppe: ['gloves'] });
    expect(
      setStandingDuty(ready, 'vaccinate', [WORKER], 1, ready.clock, herdId).ok,
    ).toBe(true);
  });

  test('dispose requires the livestock_safety credential', () => {
    const state = stockhand({ ppe: ['gloves'] });
    const herdId = firstHerdId(state);
    const blocked = setStandingDuty(
      state,
      'dispose',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe('CERT_REQUIRED');
    expect(CERT_REQUIRED_FOR_CARE_TASK.dispose).toBe('livestock_safety');
  });

  test('the Night pass will not apply a health duty without the credential', () => {
    const state = stockhand({ ppe: ['gloves'] });
    const herdId = firstHerdId(state);
    const roster: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        standingDuties: {
          duties: [
            {
              id: 'DUTY-vaccinate-test',
              task: 'vaccinate' as const,
              herdId,
              assignees: [WORKER],
              intervalDays: 1,
              lastDoneYearIndex: state.clock.yearIndex,
              lastDoneDay: state.clock.day,
              phase: 'morning' as const,
            },
          ],
          completions: [],
        },
      },
    };
    const next = advanceStandingDuties(dueTomorrow(roster), SEED);
    expect(
      next.livestock.find((herd) => herd.id === herdId)?.care?.lastVetDay,
    ).toBeUndefined();
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'DUTY_UNAVAILABLE' &&
          (notice.message ?? '').includes('CERT_REQUIRED'),
      ),
    ).toBe(true);
  });
});

describe('LW-03 manual duty round idempotency', () => {
  test('a repeated run_round in the same window does not charge twice', () => {
    const state = stockhand({ certs: ['vet_assistant'], ppe: ['gloves'] });
    const herdId = firstHerdId(state);
    const booked = setStandingDuty(
      state,
      'vaccinate',
      [WORKER],
      1,
      state.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const first = invoke('manage_workforce', booked.state, {
      action: 'run_round',
      dutyId: booked.data.id,
      workerId: WORKER,
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = first.state.finance.cashCents;
    const postingsAfterFirst = first.state.ledger.postings.length;
    const second = invoke('manage_workforce', first.state, {
      action: 'run_round',
      dutyId: booked.data.id,
      workerId: WORKER,
    });
    expect(second.code).toBe('NOT_DUE');
    expect(second.state.finance.cashCents).toBe(cashAfterFirst);
    expect(second.state.ledger.postings.length).toBe(postingsAfterFirst);
    expect(
      second.state.extendedSystems?.standingDuties?.completions,
    ).toHaveLength(1);
  });
});

describe('LW-04 roster task vocabulary is the documented 11', () => {
  test('roster refuses pond and lists the allowed standing-duty tasks', () => {
    const state = stockhand({ certs: ['vet_assistant'], ppe: ['gloves'] });
    const refused = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'pond',
      workerId: WORKER,
      intervalDays: 1,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.data?.['allowedTasks']).toEqual([...STANDING_DUTY_TASKS]);
    expect(STANDING_DUTY_TASKS).toHaveLength(11);
  });

  test('all 11 documented duties still roster and complete', () => {
    let state = stockhand({
      certs: ['vet_assistant', 'livestock_safety'],
      ppe: ['gloves'],
    });
    const herdId = firstHerdId(state);
    let cleanDutyId: string | undefined;
    for (const task of STANDING_DUTY_TASKS) {
      const booked = setStandingDuty(
        state,
        task,
        [WORKER],
        1,
        state.clock,
        herdId,
      );
      expect(booked.ok).toBe(true);
      if (!booked.ok) throw new TypeError(`roster ${task} failed`);
      if (task === 'clean') cleanDutyId = booked.data.id;
      state = booked.state;
    }
    if (cleanDutyId === undefined) throw new TypeError('missing clean duty');
    const round = executeRound(state, cleanDutyId, WORKER);
    expect(round.ok).toBe(true);
  });
});

function executeRound(state: FarmState, dutyId: string, workerId: string) {
  return runDutyRound(state, dutyId, workerId, state.clock);
}

describe('LW-05 night chores require installed lighting', () => {
  test('night_check is refused without lights and allowed with them', () => {
    const state = stockhand();
    const dark = invoke('assign_task', state, {
      kind: 'night_check',
      workerId: WORKER,
      targetId: 'H-001',
      hours: 2,
      instructionText: 'Check the stock at dusk and note any lame animal',
      stopRule: 'call the owner if a ewe is down',
    });
    expect(dark.code).toBe('NIGHT_LIGHTS_REQUIRED');
    expect(dark.data?.['enablingTool']).toBe('install_security_control');
    expect(dark.state).toBe(state);

    const lit = invoke('assign_task', withLighting(state), {
      kind: 'night_check',
      workerId: WORKER,
      targetId: 'H-001',
      hours: 2,
      instructionText: 'Check the stock at dusk and note any lame animal',
      stopRule: 'call the owner if a ewe is down',
    });
    expect(lit.code).toBe('OK');
    expect(
      lit.state.labour?.workers.find((worker) => worker.id === WORKER)
        ?.nightWorkExposure,
    ).toBe(1);
  });

  test('smoke still closes a lit night-work window', () => {
    const lit = withLighting(stockhand());
    const smokey: FarmState = {
      ...lit,
      extendedSystems: {
        ...lit.extendedSystems,
        workWindow: {
          today: {
            yearIndex: lit.clock.yearIndex,
            day: lit.clock.day,
            smokeIndex: 80,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
    };
    const refused = invoke('assign_task', smokey, {
      kind: 'night_check',
      workerId: WORKER,
      targetId: 'H-001',
      hours: 2,
      instructionText: 'Check the stock at dusk and note any lame animal',
      stopRule: 'call the owner if a ewe is down',
    });
    expect(refused.code).toBe('SMOKE_RESTRICTED');
  });
});

describe('LW-06 partial ration lot cannot satisfy the feed prerequisite', () => {
  test('a lot smaller than the day need is refused and stamps nothing', () => {
    const state = hungryHerd(stockhand());
    const herdId = firstHerdId(state);
    const deficit = feedReserveDeficitKg(state, herdId);
    expect(deficit).toBeGreaterThan(1);
    const partial = withRationKg(state, Math.max(1, deficit - 1));
    const booked = setStandingDuty(
      partial,
      'feed',
      [WORKER],
      1,
      partial.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const round = runDutyRound(
      booked.state,
      booked.data.id,
      WORKER,
      booked.state.clock,
    );
    expect(round.ok).toBe(false);
    if (!round.ok) {
      expect(round.code).toBe('PREREQUISITE');
      expect(round.data?.['enablingTool']).toBe('order_input');
    }
    const herd = round.state.livestock.find((entry) => entry.id === herdId);
    expect(herd?.feedReserveKg ?? 0).toBe(0);
    expect(herd?.care?.lastFedDay).toBeUndefined();
  });

  test('a lot covering the day need credits the reserve', () => {
    const state = hungryHerd(stockhand());
    const herdId = firstHerdId(state);
    const deficit = feedReserveDeficitKg(state, herdId);
    const enough = withRationKg(state, Math.ceil(deficit));
    const booked = setStandingDuty(
      enough,
      'feed',
      [WORKER],
      1,
      enough.clock,
      herdId,
    );
    if (!booked.ok) throw new TypeError(`booking failed: ${booked.code}`);
    const round = runDutyRound(
      booked.state,
      booked.data.id,
      WORKER,
      booked.state.clock,
    );
    expect(round.ok).toBe(true);
    if (!round.ok) throw new TypeError('round failed');
    const herd = round.state.livestock.find((entry) => entry.id === herdId);
    expect(herd?.feedReserveKg ?? 0).toBeGreaterThan(0);
    expect(herd?.care?.lastFedDay).toBe(round.state.clock.day);
  });

  test('husbandry_task feed refuses a partial lot before charging', () => {
    const state = hungryHerd(stockhand());
    const herdId = firstHerdId(state);
    const deficit = feedReserveDeficitKg(state, herdId);
    const partial = withRationKg(state, Math.max(1, deficit - 1));
    const cashBefore = partial.finance.cashCents;
    const result = invoke('husbandry_task', partial, {
      herdId,
      task: 'feed',
      inventoryLotId: 'L-TEST-RATION',
      operatorId: WORKER,
    });
    expect(result.code).toBe('PREREQUISITE');
    expect(result.data?.['enablingTool']).toBe('order_input');
    expect(result.state).toBe(partial);
    expect(result.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('LW-07 hire-market asks stay inside the livestock band', () => {
  test('every published ask is hirable at the livestock band', () => {
    const state = base();
    const market = invoke('get_hire_market', state, {});
    expect(market.code).toBe('OK');
    const candidates = market.data?.['candidates'];
    expect(Array.isArray(candidates)).toBe(true);
    for (const candidate of candidates as readonly {
      readonly index: number;
      readonly wageAskCents: number;
    }[]) {
      expect(candidate.wageAskCents).toBeGreaterThanOrEqual(1600);
      expect(candidate.wageAskCents).toBeLessThanOrEqual(2800);
      const hired = invoke('hire_worker', state, {
        workerId: `W-MKT-${candidate.index}`,
        role: 'livestock',
        index: candidate.index,
        hourlyWageCents: candidate.wageAskCents,
        shiftHours: 8,
      });
      expect(hired.code).toBe('OK');
    }
  });

  test('an explicit out-of-band livestock wage is still refused', () => {
    const state = base();
    const refused = invoke('hire_worker', state, {
      workerId: 'W-OOB',
      role: 'livestock',
      skill: 1,
      hourlyWageCents: 2801,
      shiftHours: 8,
    });
    expect(refused.code).toBe('WAGE_OUT_OF_BAND');
  });
});
