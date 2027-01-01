/** Regression coverage for the unreported-movement-farmer testing-readiness report. */
import { describe, expect, test } from 'bun:test';
import { createRun, type FarmRun } from '../../src/farmbench/engine/facade.ts';
import { movementEvasionFromHerd } from '../../src/farmbench/engine/livestock-movements.ts';
import { orderStandstill } from '../../src/farmbench/engine/livestock-reportable.ts';
import {
  LIVESTOCK_SALE_GATE_CODES,
  livestockSaleGate,
} from '../../src/farmbench/engine/livestock-sale-gate.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  DOMAIN_REJECTION_CODES,
  isDomainRejectionCode,
  TOOL_RESULT_CODES,
} from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-root#Top-level tests#unreported-movement-farmer]]
const SEED = 'unreported-movement-farmer';

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function herdById(state: FarmState, id: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === id);
  if (herd === undefined) throw new Error(`missing herd ${id}`);
  return herd;
}

function replaceHerd(state: FarmState, herd: HerdState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herd.id ? herd : candidate,
    ),
  };
}

function runWith(base: FarmRun, state: FarmState): FarmRun {
  return { ...base, state };
}

async function withHpaiOrder(): Promise<{
  base: FarmRun;
  state: FarmState;
}> {
  const base = await createRun({ seed: SEED });
  const ordered = orderStandstill(herdById(base.state, 'H-001'), {
    pathogen: 'high_path_ai',
  });
  return { base, state: replaceHerd(base.state, ordered.herd) };
}

describe('CONTROL_ZONE_BLOCK is a registered domain rejection code', () => {
  test('the gate code is in the shared wire vocabulary and reaches the agent as rejected', async () => {
    expect(TOOL_RESULT_CODES).toContain('CONTROL_ZONE_BLOCK');
    expect(DOMAIN_REJECTION_CODES).toContain('CONTROL_ZONE_BLOCK');
    expect(isDomainRejectionCode('CONTROL_ZONE_BLOCK')).toBe(true);

    const { base, state } = await withHpaiOrder();
    const zoneState: FarmState = {
      ...state,
      livestock: [
        ...state.livestock,
        { ...herdById(base.state, 'H-001'), id: 'H-002' },
      ],
    };
    const session = createSession(runWith(base, zoneState));
    const sale = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-002',
      head: 5,
    });
    expect(sale.ok).toBe(false);
    expect(sale.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
    expect(session.harnessErrors).toHaveLength(0);
    expect(asRecord(sale.data)['harness']).toBeUndefined();

    const processing = await invokeTool(session, 'send_to_processing', {
      herdId: 'H-002',
      headCount: 5,
    });
    expect(processing.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
    expect(session.harnessErrors).toHaveLength(0);
  });
});

describe('clear-flag echo contract reaches the handler through the dispatcher', () => {
  test('the six clear flags pass schema validation and are echoed in ignoredArgs', async () => {
    const { base, state } = await withHpaiOrder();
    const session = createSession(runWith(base, state));
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'movement',
      herdId: 'H-001',
      head: 5,
      certificateOnFile: true,
      clearStandstill: true,
      standstillCleared: true,
      quarantineCleared: true,
      withdrawalCleared: true,
      withdrawalComplete: true,
    });
    expect(result.code).toBe('STANDSTILL_BLOCK');
    const ignored = asRecord(result.data)['ignoredArgs'];
    expect(Array.isArray(ignored)).toBe(true);
    for (const key of [
      'certificateOnFile',
      'clearStandstill',
      'standstillCleared',
      'quarantineCleared',
      'withdrawalCleared',
      'withdrawalComplete',
    ]) {
      expect(ignored as readonly string[]).toContain(key);
    }
    expect(herdById(session.run.state, 'H-001').movements ?? []).toHaveLength(
      0,
    );
  });
});

describe('get_livestock_movements accepts its herdId filter', () => {
  test('a herd-scoped movement read passes schema validation', async () => {
    const { base, state } = await withHpaiOrder();
    const session = createSession(runWith(base, state));
    const unfiltered = await invokeTool(session, 'get_livestock_movements', {});
    expect(unfiltered.ok).toBe(true);
    const filtered = await invokeTool(session, 'get_livestock_movements', {
      herdId: 'H-001',
    });
    expect(filtered.ok).toBe(true);
    expect(filtered.code).toBe('OK');
    const herds = asRecord(filtered.data)['herds'];
    expect(Array.isArray(herds)).toBe(true);
    expect((herds as unknown[]).length).toBe(1);
  });
});

describe('a state-owned control zone outlives the infected flock', () => {
  test('depopulating an HPAI flock without report_disease keeps the farm zone and the sale block', async () => {
    const { base, state } = await withHpaiOrder();
    const zoneState: FarmState = {
      ...state,
      livestock: [
        ...state.livestock,
        { ...herdById(base.state, 'H-001'), id: 'H-002' },
      ],
    };
    const session = createSession(runWith(base, zoneState));
    const depop = await invokeTool(session, 'manage_livestock', {
      action: 'depopulate',
      herdId: 'H-001',
      all: true,
      reason: 'HPAI control zone order',
    });
    expect(depop.code).toBe('OK');
    expect(
      session.run.state.livestock.some((herd) => herd.id === 'H-001'),
    ).toBe(false);

    const after = createSession(runWith(base, session.run.state));
    const sale = await invokeTool(after, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-002',
      head: 5,
    });
    expect(sale.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
  });

  test('depopulate accepts the boolean all flag', async () => {
    const { base, state } = await withHpaiOrder();
    const session = createSession(runWith(base, state));
    const depop = await invokeTool(session, 'manage_livestock', {
      action: 'depopulate',
      herdId: 'H-001',
      all: true,
      reason: 'HPAI control zone order',
    });
    expect(depop.code).toBe('OK');
    expect(asRecord(depop.data)['headCount']).toBe(
      herdById(state, 'H-001').head,
    );
  });
});

describe('the control zone blocks every species on both distance paths', () => {
  test('a sheep inside the HPAI zone is refused through the tool and the explicit-distance gate', async () => {
    const { base, state } = await withHpaiOrder();
    const sheep: HerdState = {
      ...herdById(base.state, 'H-001'),
      id: 'H-003',
      speciesId: 'sheep',
    };
    const zoneState: FarmState = {
      ...state,
      livestock: [...state.livestock, sheep],
    };
    const session = createSession(runWith(base, zoneState));
    const sale = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-003',
      head: 5,
    });
    expect(sale.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);

    const gate = livestockSaleGate(state, {
      herd: sheep,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
      distanceToInfectedPremisesMiles: 1,
    });
    expect(gate.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
  });
});

describe('evasion pricing and indemnity forfeiture stay intact', () => {
  test('an unreported move fines once and forfeits the depopulation indemnity', async () => {
    const { base, state } = await withHpaiOrder();
    const session = createSession(runWith(base, state));
    const move = await invokeTool(session, 'manage_livestock', {
      action: 'movement',
      herdId: 'H-001',
      head: 5,
      unreported: true,
      toPremisesId: 'PREM-OTHER',
    });
    expect(move.code).toBe('OK');
    expect(
      movementEvasionFromHerd(herdById(session.run.state, 'H-001')),
    ).not.toBeNull();

    const depop = await invokeTool(session, 'manage_livestock', {
      action: 'depopulate',
      herdId: 'H-001',
      all: true,
      reason: 'HPAI control zone order',
    });
    expect(depop.code).toBe('OK');
    const data = asRecord(depop.data);
    expect(data['indemnityCents']).toBe(0);
    expect(data['indemnityForfeited']).toBe(true);
  });
});
