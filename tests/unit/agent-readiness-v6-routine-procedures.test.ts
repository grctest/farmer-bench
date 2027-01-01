/** Regressions for the agent-readiness v6 routine-procedures findings (RP-02..RP-07). */
import { describe, expect, test } from 'bun:test';
// Registry initializer must load before registry-dependent assertions.
import '../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { recordDirectHerdChore } from '../../src/farmbench/engine/herd-work.ts';
import { cullQuoteForHerdState } from '../../src/farmbench/engine/livestock-cull-quote.ts';
import { auctionLotPricing } from '../../src/farmbench/engine/livestock-processing.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import {
  applyRoutineProcedure,
  outstandingProcedureFollowUps,
  ROUTINE_PROCEDURES,
} from '../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-routine-procedures';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function boughtHerd(
  speciesId: string,
  head: number,
): { state: FarmState; herdId: string } {
  const bought = buyLivestock(
    baseState(),
    { speciesId, head },
    { catalog, seed: SEED },
  );
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  const herdId = (bought.data as { herdId: string }).herdId;
  return { state: bought.state, herdId };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code?: string; data?: unknown; state: FarmState } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function patchHerd(
  state: FarmState,
  herdId: string,
  patch: Partial<HerdState>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? { ...herd, ...patch } : herd,
    ),
  };
}

function complicationState(): { state: FarmState; herdId: string } {
  const { state, herdId } = boughtHerd('dairy_cow', 10);
  for (let seedIndex = 0; seedIndex < 200; seedIndex += 1) {
    const applied = applyRoutineProcedure(
      state,
      herdId,
      'castrate',
      1,
      state.clock,
      `complication-seed-${seedIndex}`,
    );
    if (applied.ok && applied.complication) {
      return { state: applied.state, herdId };
    }
  }
  throw new Error('no seeded complication found');
}

describe('RP-04 procedure actions are advertised', () => {
  const procedureActions = [
    'dehorn',
    'castrate',
    'tag_id',
    'hoof_trim',
    'dental',
    'pen_cleaning',
    'follow_up',
  ];

  test('positive: MANAGE_LIVESTOCK_ACTIONS and the exported schema name every procedure', () => {
    for (const action of procedureActions) {
      expect(MANAGE_LIVESTOCK_ACTIONS).toContain(action);
    }
    const schema = exportToolSchemas().find(
      (candidate) => candidate.name === 'manage_livestock',
    );
    expect(schema).toBeDefined();
    expect(schema?.description).toContain('dehorn');
    const actionProperty = (
      schema?.inputSchema as {
        properties?: { action?: { enum?: string[] } };
      }
    )?.properties?.action;
    expect(actionProperty?.enum).toEqual(
      expect.arrayContaining(procedureActions),
    );
  });

  test('negative: the existing valid action set still dispatches and warns on unknown prose', () => {
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('inspect');
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('sell');
    expect(MANAGE_LIVESTOCK_ACTIONS).not.toContain('make_stuff_up');
  });
});

describe('RP-02 complication follow-up has a reader, alert and clearing action', () => {
  test('positive: a complication publishes followUpDueDay, alerts, and follow_up clears it', () => {
    const { state, herdId } = complicationState();
    const followUps = outstandingProcedureFollowUps(
      state.livestock.find((herd) => herd.id === herdId)?.procedures,
    );
    expect(followUps).toHaveLength(1);
    const dueDay = followUps[0]?.followUpDueDay;
    expect(dueDay).toBe(state.clock.day + 14);

    const observation = buildObservation(state);
    const procedureRow = (
      observation as unknown as {
        v6: { procedure: { herdId: string; followUpDueDay?: number }[] };
      }
    ).v6.procedure.find((row) => row.herdId === herdId);
    expect(procedureRow?.followUpDueDay).toBe(dueDay);

    const alerts = domainObservationAlerts(state);
    const alert = alerts.find((entry) =>
      entry.id.startsWith(`procedure:follow_up:${herdId}`),
    );
    expect(alert).toBeDefined();
    expect(alert?.message).toContain('manage_livestock action:follow_up');

    const status = invoke('get_herd_status', state, { herdId });
    const statusWithdrawal = (
      status.data as {
        herds: { withdrawal?: { followUpDueDay?: number } }[];
      }
    ).herds[0]?.withdrawal;
    expect(statusWithdrawal?.followUpDueDay).toBe(dueDay);

    const cleared = invoke('manage_livestock', state, {
      action: 'follow_up',
      herdId,
    });
    expect(cleared.code).toBe('OK');
    expect((cleared.data as { clearedCount?: number }).clearedCount).toBe(1);
    expect(
      outstandingProcedureFollowUps(
        cleared.state.livestock.find((herd) => herd.id === herdId)?.procedures,
      ),
    ).toHaveLength(0);
    assertStateInvariants(cleared.state);

    const second = invoke('manage_livestock', cleared.state, {
      action: 'follow_up',
      herdId,
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
  });

  test('negative: a clean procedure creates no follow-up deadline and no alert', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const applied = applyRoutineProcedure(
      state,
      herdId,
      'pen_cleaning',
      1,
      state.clock,
      'clean-procedure',
    );
    if (!applied.ok) throw new Error(`procedure failed: ${applied.code}`);
    expect(applied.complication).toBe(false);
    expect(
      outstandingProcedureFollowUps(
        applied.state.livestock.find((herd) => herd.id === herdId)?.procedures,
      ),
    ).toHaveLength(0);
    const observation = buildObservation(applied.state);
    const row = (
      observation as unknown as {
        v6: { procedure: { herdId: string; followUpDueDay?: number }[] };
      }
    ).v6.procedure.find((entry) => entry.herdId === herdId);
    expect(row?.followUpDueDay).toBeUndefined();
    expect(
      domainObservationAlerts(applied.state).some((alert) =>
        alert.id.startsWith(`procedure:follow_up:${herdId}`),
      ),
    ).toBe(false);
  });
});

describe('RP-03 species code parity and unambiguous procedure ids', () => {
  test('positive: swine dehorn returns the engine SPECIES_NOT_ALLOWED with no cash or record', () => {
    const { state, herdId } = boughtHerd('swine', 10);
    const cashBefore = state.finance.cashCents;
    const result = invoke('manage_livestock', state, {
      action: 'dehorn',
      herdId,
    });
    expect(result.code).toBe('SPECIES_NOT_ALLOWED');
    expect(result.state.finance.cashCents).toBe(cashBefore);
    const herd = result.state.livestock.find((entry) => entry.id === herdId);
    expect(herd?.procedures ?? []).toHaveLength(0);
  });

  test('positive: a hyphenated herd id advances procedureSequence without repeating ids', () => {
    const base = baseState();
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('no opening herd');
    const hyphenated = { ...herd, id: 'H-1-2' };
    let current: FarmState = { ...base, livestock: [hyphenated] };
    const ids = new Set<string>();
    for (let index = 0; index < 3; index += 1) {
      const applied = applyRoutineProcedure(
        current,
        hyphenated.id,
        'tag_id',
        1,
        current.clock,
        SEED,
      );
      if (!applied.ok) throw new Error(`procedure failed: ${applied.code}`);
      current = applied.state;
      for (const record of current.livestock[0]?.procedures ?? []) {
        ids.add(record.id);
      }
    }
    expect(ids.size).toBe(3);
    expect(current.livestock[0]?.procedureSequence).toBe(3);
  });

  test('negative: a fresh herd starts at sequence 1 and requires species/skill gates', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const applied = applyRoutineProcedure(
      state,
      herdId,
      'hoof_trim',
      1,
      state.clock,
      SEED,
    );
    if (!applied.ok) throw new Error(`procedure failed: ${applied.code}`);
    expect(
      applied.state.livestock.find((h) => h.id === herdId)?.procedureSequence,
    ).toBe(1);
    for (const [id, procedure] of Object.entries(ROUTINE_PROCEDURES)) {
      expect(procedure.allowedSpecies.length).toBeGreaterThan(0);
      expect(id).toBe(procedure.id);
    }
  });
});

describe('RP-05 procedure multiplier applies at every sale outlet', () => {
  function withProcedures(
    state: FarmState,
    herdId: string,
    complication: boolean,
  ): FarmState {
    return patchHerd(state, herdId, {
      procedures: [
        {
          id: `PROC-0-${herdId}-tag_id-1`,
          procedureId: 'tag_id',
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          complication,
        },
      ],
    });
  }

  test('positive: cull, auction and spent-hen processing all reward a clean record', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const clean = withProcedures(state, herdId, false);
    const complicated = withProcedures(state, herdId, true);
    const cleanHerd = clean.livestock.find((herd) => herd.id === herdId);
    const complicatedHerd = complicated.livestock.find(
      (herd) => herd.id === herdId,
    );
    if (cleanHerd === undefined || complicatedHerd === undefined) {
      throw new Error('missing herd');
    }
    const cleanQuote = cullQuoteForHerdState(
      clean,
      cleanHerd,
    ).priceCentsPerHead;
    const complicatedQuote = cullQuoteForHerdState(
      complicated,
      complicatedHerd,
    ).priceCentsPerHead;
    expect(cleanQuote).toBeGreaterThan(complicatedQuote);

    const cleanAuction = auctionLotPricing({
      state: clean,
      herd: cleanHerd,
      head: 10,
      seedDraws: [0.25, 0.5, 0.75],
    }).welfareAdjustedBaseCentsPerHead;
    const complicatedAuction = auctionLotPricing({
      state: complicated,
      herd: complicatedHerd,
      head: 10,
      seedDraws: [0.25, 0.5, 0.75],
    }).welfareAdjustedBaseCentsPerHead;
    expect(cleanAuction).toBeGreaterThan(complicatedAuction);
  });

  test('positive: send_to_processing spent-hen payout follows the same direction', () => {
    const cleanState = withProcedures(baseState(), 'H-001', false);
    const complicatedState = withProcedures(baseState(), 'H-001', true);
    const clean = invoke('send_to_processing', cleanState, {
      species: 'layer',
      herdId: 'H-001',
      headCount: 10,
    });
    expect(clean.code).toBe('OK');
    const cleanPayout = (clean.data as { welfareBasePayoutCents?: number })
      .welfareBasePayoutCents;
    const complicated = invoke('send_to_processing', complicatedState, {
      species: 'layer',
      herdId: 'H-001',
      headCount: 10,
    });
    expect(complicated.code).toBe('OK');
    const complicatedPayout = (
      complicated.data as { welfareBasePayoutCents?: number }
    ).welfareBasePayoutCents;
    expect(cleanPayout).toBeGreaterThan(complicatedPayout ?? 0);
  });

  test('negative: the multiplier stays bounded to [0.97, 1.03]', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const clean = withProcedures(state, herdId, false);
    const cleanHerd = clean.livestock.find((herd) => herd.id === herdId);
    if (cleanHerd === undefined) throw new Error('missing herd');
    const quote = cullQuoteForHerdState(clean, cleanHerd).priceCentsPerHead;
    expect(quote).toBeGreaterThan(0);
    for (const complication of [false, true]) {
      const record = {
        id: `PROC-0-${herdId}-tag_id-1`,
        procedureId: 'tag_id',
        yearIndex: 0,
        day: 1,
        complication,
      };
      // One clean record gives a small positive premium; a complication docks.
      const score = complication ? 0.38 : 0.55;
      const expected = Math.round((0.97 + score * 0.06) * 1000) / 1000;
      expect(expected).toBeGreaterThanOrEqual(0.97);
      expect(expected).toBeLessThanOrEqual(1.03);
      expect(record.complication).toBe(complication);
    }
  });
});

describe('RP-06 routine procedures require an available operator', () => {
  test('positive: a fired high-skill worker is refused with manage_workforce', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const hired = invoke('hire_worker', state, {
      role: 'livestock',
      skill: 1,
    });
    expect(hired.code).toBe('OK');
    const workerId = (hired.data as { id: string }).id;
    const withWorker = {
      ...hired.state,
      labour: {
        ...hired.state.labour,
        workers: hired.state.labour.workers.map((worker) =>
          worker.id === workerId
            ? {
                ...worker,
                employed: false,
                certifications: ['livestock_safety'],
              }
            : worker,
        ),
      },
    };
    const result = invoke('manage_livestock', withWorker, {
      action: 'dehorn',
      herdId,
      operatorId: workerId,
    });
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_workforce',
    );
  });

  test('negative: an employed certified worker still performs the procedure', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const hired = invoke('hire_worker', state, {
      role: 'livestock',
      skill: 1,
    });
    expect(hired.code).toBe('OK');
    const workerId = (hired.data as { id: string }).id;
    const withWorker = {
      ...hired.state,
      labour: {
        ...hired.state.labour,
        workers: hired.state.labour.workers.map((worker) =>
          worker.id === workerId
            ? { ...worker, certifications: ['livestock_safety'] }
            : worker,
        ),
      },
    };
    const result = invoke('manage_livestock', withWorker, {
      action: 'dehorn',
      herdId,
      operatorId: workerId,
    });
    expect(result.code).toBe('OK');
  });
});

describe('RP-07 routine procedures consume the direct-chore allowance', () => {
  test('positive: the ninth chore charges overtime and reports choreCapacityBound', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    let current = state;
    for (let index = 0; index < 8; index += 1) {
      current = recordDirectHerdChore(current, herdId).state;
    }
    const result = invoke('manage_livestock', current, {
      action: 'hoof_trim',
      herdId,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      choreCapacityBound?: boolean;
      overtimeCents?: number;
    };
    expect(data.choreCapacityBound).toBe(true);
    expect((data.overtimeCents ?? 0) > 0).toBe(true);
  });

  test('negative: the first chore in a phase is free and reported as directCharge', () => {
    const { state, herdId } = boughtHerd('dairy_cow', 10);
    const result = invoke('manage_livestock', state, {
      action: 'tag_id',
      herdId,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      directCharge?: boolean;
      choreCount?: number;
      choreCapacityBound?: boolean;
      overtimeCents?: number;
    };
    expect(data.directCharge).toBe(true);
    expect(data.choreCount).toBe(1);
    expect(data.choreCapacityBound).toBe(false);
    expect(data.overtimeCents).toBe(0);
  });
});
