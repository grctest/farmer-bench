/**
 * Regression coverage for the deadstock-versus-cull sales-readiness v2 lens:
 * carcass-state sale gate, oldest-death disposal clock, observation floor,
 * seam-independent deadstock alerts, unified disposal fee, and cull quoting.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  disposalClock,
  staleDisposalClock,
} from '../../src/farmbench/engine/livestock-husbandry.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import {
  advancePredationNight,
  DISPOSAL_METHODS,
  deadStockDisposalGate,
  predationAlerts,
} from '../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v2-deadstock-vs-cull';
const CLOCK = {
  yearIndex: 0,
  day: 1,
  phase: 'morning' as const,
  ticks: 0,
};

function baseState(clock = CLOCK): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock } as FarmState;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
): ReturnType<NonNullable<ReturnType<typeof findTool>>['invoke']> {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function deathMovement(day: number, id = `MV-H-001-${day}`) {
  return { id, kind: 'death' as const, head: 1, yearIndex: 0, day };
}

function stateWithDeaths(days: readonly number[], clock = CLOCK): FarmState {
  const base = baseState(clock);
  return {
    ...base,
    livestock: base.livestock.map((herd) =>
      herd.id === 'H-001'
        ? { ...herd, movements: days.map((day) => deathMovement(day)) }
        : herd,
    ),
  } as FarmState;
}

describe('F-01 carcass state blocks a live sale', () => {
  test('a night death with no dead individual rows refuses the sale', async () => {
    const run = await createRun({
      seed: '1',
      spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
    });
    const session = createSession(run);
    for (let i = 0; i < 3; i += 1) {
      await invokeTool(session, 'end_phase', {}, `f01-${i}`);
    }
    await invokeTool(session, 'end_day', {}, 'f01-end');
    const herd = (session.run.state as FarmState).livestock[0] as HerdState;
    expect(
      (herd.individuals ?? []).filter(
        (animal) => animal.status === 'dead' || animal.healthStatus === 'dead',
      ).length,
    ).toBe(0);
    const cashBefore = (session.run.state as FarmState).finance.cashCents;
    const sale = await invokeTool(
      session,
      'manage_livestock',
      { action: 'sell', herdId: 'H-001', head: 1 },
      'f01-sell',
    );
    expect(sale.code).toBe('DEADSTOCK_NOT_SALEABLE');
    expect((session.run.state as FarmState).finance.cashCents).toBe(cashBefore);
    // Disposal clears the gate and the sale settles.
    const disposed = await invokeTool(
      session,
      'husbandry_task',
      { herdId: 'H-001', task: 'dispose', method: 'render' },
      'f01-dispose',
    );
    expect(disposed.code).toBe('OK');
    const after = await invokeTool(
      session,
      'manage_livestock',
      { action: 'sell', herdId: 'H-001', head: 1 },
      'f01-sell-2',
    );
    expect(after.code).toBe('OK');
  });

  test('a death movement blocks even when no individual rows exist', () => {
    const state = stateWithDeaths([1]);
    const sale = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-001',
      head: 1,
    });
    expect(sale.code).toBe('DEADSTOCK_NOT_SALEABLE');
    expect(sale.data).toMatchObject({
      domainCode: 'DEADSTOCK_NOT_SALEABLE',
      enablingTool: 'husbandry_task action:dispose',
    });
  });
});

describe('F-02 disposal clock uses the oldest outstanding death', () => {
  test('deaths day 1 and day 4 are late at day 6', () => {
    const state = stateWithDeaths([1, 4], {
      yearIndex: 0,
      day: 6,
      phase: 'morning',
      ticks: 0,
    });
    const herd = state.livestock[0] as HerdState;
    expect(staleDisposalClock(herd, 6)).not.toBeNull();
    const clock = disposalClock({
      deathOrdinals: [1, 4],
      disposeOrdinals: [],
      clockOrdinal: 6,
      conditionSeverity: 0.1,
    });
    expect(clock.code).toBe('DISPOSAL_LATE');
    expect(clock.daysSinceDeath).toBe(5);
  });
});

describe('F-03 observation surfaces deadstock and culls', () => {
  test('bounded observation includes disposal and culls', () => {
    const state = stateWithDeaths([1]);
    const cullHerd = {
      ...(state.livestock[0] as HerdState),
      id: 'H-CD',
      speciesId: 'dairy_cow',
      head: 5,
      scc: 900,
      conditionScore: 2,
      daysSinceBirth: 400,
    } as HerdState;
    const withCull = {
      ...state,
      livestock: [...state.livestock, cullHerd],
    } as FarmState;
    const slices = buildSalesObservationSlices(withCull);
    expect(slices?.disposal).toBeDefined();
    expect(slices?.culls).toBeDefined();
    const disposal = slices?.disposal?.find((row) => row.herdId === 'H-001');
    expect(disposal?.enablingTool).toBe('husbandry_task action:dispose');
    expect(disposal?.outstandingCarcasses).toBe(1);
  });
});

describe('F-04 deadstock alerts do not need a predation seam', () => {
  test('an unregistered herd gets a carcass alert', () => {
    const state = stateWithDeaths([1]);
    const alerts = predationAlerts(state, SEED);
    const carcass = alerts.find(
      (alert) => alert.id === 'predation:dead-stock:H-001',
    );
    expect(carcass).toBeDefined();
    expect(carcass?.requires).toBe('husbandry_task action:dispose');
    expect(carcass?.enablingTool).toBe('husbandry_task');
    expect(carcass?.deadlineHoursRemaining).toBeGreaterThan(0);
  });

  test('an overdue notice fires for an unregistered herd', () => {
    const state = stateWithDeaths([1], {
      yearIndex: 0,
      day: 5,
      phase: 'morning',
      ticks: 0,
    });
    const next = advancePredationNight(state, SEED, state.clock);
    const notice = next.notices.find(
      (candidate) => candidate.code === 'DEAD_STOCK_OVERDUE',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('husbandry_task');
  });
});

describe('F-07/F-08 one shared disposal fee and a zero-cost empty yard', () => {
  test('husbandry dispose charges the DISPOSAL_METHODS render fee', () => {
    const state = stateWithDeaths([1]);
    const before = state.finance.cashCents;
    const result = invoke('husbandry_task', state, {
      herdId: 'H-001',
      task: 'dispose',
      method: 'render',
    });
    expect(result.code).toBe('OK');
    expect(
      (
        result.data as Record<string, unknown> & {
          disposal: { methodCents: number };
        }
      ).disposal.methodCents,
    ).toBe(DISPOSAL_METHODS.render.costCents);
    expect(before - result.state.finance.cashCents).toBe(
      DISPOSAL_METHODS.render.costCents,
    );
  });

  test('husbandry dispose with no carcasses costs zero', () => {
    const state = baseState();
    const before = state.finance.cashCents;
    const result = invoke('husbandry_task', state, {
      herdId: 'H-001',
      task: 'dispose',
      method: 'render',
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(before);
    expect((result.data as { disposal: { code: string } }).disposal.code).toBe(
      'DISPOSAL_ROUTINE',
    );
  });
});

describe('F-09 deadStockDisposalGate reads disease severity', () => {
  test('a diseased carcass gets the long end of the deadline window', () => {
    const healthy = stateWithDeaths([1]);
    const diseased = {
      ...healthy,
      livestock: healthy.livestock.map((herd) =>
        herd.id === 'H-001'
          ? { ...herd, disease: { severity: 1, pathogen: 'enteric' } }
          : herd,
      ),
    } as unknown as FarmState;
    const healthyGate = deadStockDisposalGate(
      healthy.livestock[0] as HerdState,
      healthy.clock,
    );
    const diseasedGate = deadStockDisposalGate(
      diseased.livestock[0] as HerdState,
      diseased.clock,
    );
    expect(healthyGate.deadlineHours).toBe(48);
    expect(diseasedGate.deadlineHours).toBe(72);
  });
});

describe('F-13 deadstock rejection names the deadstock reason', () => {
  test('a scoped dead animal reports the deadstock message, not withdrawal', () => {
    const state = baseState();
    const herd = state.livestock[0] as HerdState;
    const deadId = 'H-001-A0001';
    const withDeadRow = {
      ...state,
      livestock: [
        {
          ...herd,
          individuals: [
            {
              id: deadId,
              status: 'dead',
              healthStatus: 'dead',
            },
          ],
        },
      ],
    } as unknown as FarmState;
    const sale = invoke('manage_livestock', withDeadRow, {
      action: 'sell',
      herdId: 'H-001',
      head: 1,
      animalIds: [deadId],
    });
    expect(sale.code).toBe('DEADSTOCK_NOT_SALEABLE');
    const reason = String((sale.data as { reason?: string }).reason);
    expect(reason.toLowerCase()).toContain('dead stock');
    expect(reason.toLowerCase()).not.toContain('withdrawal gate');
  });
});

describe('F-11 get_cull_quote reads state class and names the sale tool', () => {
  test('a high-SCC dairy cow quotes the dairy_cow class', () => {
    const state = baseState();
    const cow = {
      ...(state.livestock[0] as HerdState),
      id: 'H-CD',
      speciesId: 'dairy_cow',
      head: 5,
      scc: 900,
      conditionScore: 2,
      daysSinceBirth: 400,
    } as HerdState;
    const withCow = { ...state, livestock: [cow] } as FarmState;
    const quote = invoke('get_cull_quote', withCow, { herdId: 'H-CD' });
    expect(quote.code).toBe('OK');
    expect((quote.data as { cullClass?: string }).cullClass).toBe('dairy_cow');
    expect((quote.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_livestock action:sell',
    );
  });
});

describe('F-06 caller price marks never settle the cull sale', () => {
  test('the handler echoes caller price marks and settles the engine quote', () => {
    const state = baseState();
    const before = state.finance.cashCents;
    const sale = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-001',
      head: 1,
      priceCentsPerHead: 9_999_999,
      priceCentsPerKg: 9_999,
      cullClass: 'prime',
      commissionBps: 1,
    });
    expect(sale.code).toBe('OK');
    const data = sale.data as Record<string, unknown>;
    expect(data['priceCentsPerHead']).toBeLessThan(9_999_999);
    expect(data['ignoredArgs']).toContain('priceCentsPerHead');
    expect(data['priceSource']).toBe('cull-value-default');
    expect(data['settlementTicketId']).toBeDefined();
    expect(sale.state.finance.cashCents).toBeGreaterThan(before);
  });
});
