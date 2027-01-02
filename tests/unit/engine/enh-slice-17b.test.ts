/**
 * Batch slice 17b: complaint reputation mirroring, unknown-wind drift
 * alignment, per-processor standing keys, welfare margin scaling, landlord
 * key resolution and equipment-share standing timing.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  driftComplaintRisk,
  NEIGHBOUR_BEARING_DEG,
  recordNeighbourComplaint,
  UNKNOWN_WIND_ALIGNMENT,
} from '../../../src/farmbench/engine/community.ts';
import {
  getCounterpartyReputation,
  getProcessorReputationScore,
  landlordReputationKey,
  recordProcessorStanding,
  recordWelfareReputation,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-17b]]
const SEED = 'enh-slice-17b';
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
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function standingOf(state: FarmState, neighbourId: string): number {
  return (
    state.neighbours?.find((neighbour) => neighbour.id === neighbourId)
      ?.standing ?? 0
  );
}

function reputationScoreOf(state: FarmState, key: string): number {
  return getCounterpartyReputation(state, key).score;
}

describe('complaint reputation mirror (neighbour-town NT-01 / neighbour-creek NC-01 / neighbour-farmer NEW-01)', () => {
  test('positive: one complaint moves the row and the graph by the same delta', () => {
    const state = base();
    const neighbourId = state.neighbours?.[0]?.id;
    if (neighbourId === undefined) throw new Error('no neighbour');
    const key = `neighbour:${neighbourId}`;
    const rowBefore = standingOf(state, neighbourId);
    const graphBefore = reputationScoreOf(state, key);
    const next = recordNeighbourComplaint(state, neighbourId, state.clock, {
      kind: 'noise',
      magnitude: 1,
    });
    const rowDelta = standingOf(next, neighbourId) - rowBefore;
    const graphDelta = reputationScoreOf(next, key) - graphBefore;
    expect(rowDelta).toBeLessThan(0);
    expect(graphDelta).toBe(rowDelta);
  });

  test('negative: an unknown neighbour changes neither store', () => {
    const state = base();
    const key = 'neighbour:neighbour-unknown';
    const next = recordNeighbourComplaint(
      state,
      'neighbour-unknown',
      state.clock,
      { kind: 'noise', magnitude: 1 },
    );
    expect(next.neighbours).toEqual(state.neighbours);
    expect(next.reputation?.counterparties[key]).toBeUndefined();
  });

  test('negative: the file_complaint tool mirrors exactly once', () => {
    const state = base();
    const neighbourId = state.neighbours?.[0]?.id;
    if (neighbourId === undefined) throw new Error('no neighbour');
    const key = `neighbour:${neighbourId}`;
    const rowBefore = standingOf(state, neighbourId);
    const graphBefore = reputationScoreOf(state, key);
    const result = invoke('file_complaint', state, {
      neighbourId,
      kind: 'trespass',
      magnitude: 1,
      evidence: state.fields[0]?.id ?? '',
    });
    expect(result.code).toBe('OK');
    expect(reputationScoreOf(result.state, key) - graphBefore).toBe(
      standingOf(result.state, neighbourId) - rowBefore,
    );
  });
});

describe('unknown wind direction alignment (wind-drift WD-06)', () => {
  test('positive: unknown direction is half-weighted, not fully downwind', () => {
    const state = base();
    const neighbour = state.neighbours?.find(
      (candidate) => candidate.kind === 'farm',
    );
    if (neighbour === undefined) throw new Error('no farm neighbour');
    const bearing = NEIGHBOUR_BEARING_DEG[neighbour.bearing];
    const cropId = neighbour.cropId;
    const aligned = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 5, windDirectionDeg: (bearing + 180) % 360 },
      cropId,
    );
    const unknown = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 5 },
      cropId,
    );
    expect(aligned).toBeGreaterThan(0);
    expect(unknown).toBeGreaterThan(0);
    expect(unknown).toBeLessThan(aligned);
    expect(unknown).toBeCloseTo(aligned * UNKNOWN_WIND_ALIGNMENT, 2);
  });

  test('negative: a known upwind direction still yields no risk', () => {
    const state = base();
    const neighbour = state.neighbours?.find(
      (candidate) => candidate.kind === 'farm',
    );
    if (neighbour === undefined) throw new Error('no farm neighbour');
    const bearing = NEIGHBOUR_BEARING_DEG[neighbour.bearing];
    expect(
      driftComplaintRisk(
        { neighbours: [neighbour] },
        { windMs: 5, windDirectionDeg: bearing },
        neighbour.cropId,
      ),
    ).toBe(0);
  });
});

describe('processor standing keys (processor PR-01)', () => {
  test('positive: per-processor records are written and stay differentiated', () => {
    const state = base();
    const start = getProcessorReputationScore(state);
    const first = recordProcessorStanding(state, -5, 'welfare below', 'P-1');
    const both = recordProcessorStanding(first, 5, 'welfare met', 'P-2');
    expect(getProcessorReputationScore(both, 'P-1')).toBe(start - 5);
    expect(getProcessorReputationScore(both, 'P-2')).toBe(start);
    expect(getProcessorReputationScore(both, 'P-1')).toBeLessThan(
      getProcessorReputationScore(both, 'P-2'),
    );
    expect(both.reputation?.counterparties['processor:P-1']).toBeDefined();
  });

  test('negative: no processor id keeps the base key authority', () => {
    const state = base();
    const before = getProcessorReputationScore(state);
    const next = recordProcessorStanding(state, -3, 'welfare below');
    expect(getProcessorReputationScore(next)).toBe(before - 3);
    expect(Object.keys(next.reputation?.counterparties ?? {})).not.toContain(
      'processor:undefined',
    );
  });
});

describe('welfare margin scaling (processor PR-02)', () => {
  test('positive: a high welfare score earns more than a borderline one', () => {
    const state = base();
    const borderline = recordWelfareReputation(state, 'H-1', 55);
    const excellent = recordWelfareReputation(state, 'H-1', 90);
    const start = getProcessorReputationScore(state);
    expect(getProcessorReputationScore(excellent)).toBeGreaterThan(
      getProcessorReputationScore(borderline),
    );
    expect(getProcessorReputationScore(excellent) - start).toBe(3);
  });

  test('negative: exactly at the threshold the gain is still one', () => {
    const state = base();
    const atThreshold = recordWelfareReputation(state, 'H-1', 50);
    expect(getProcessorReputationScore(atThreshold)).toBe(
      getProcessorReputationScore(state) + 1,
    );
  });
});

describe('landlord key resolution (landlord-hansen LH-02)', () => {
  test('positive: a terminated first agreement is skipped for an active one', () => {
    const state = base();
    const agreement = state.leases?.agreements[0];
    if (agreement === undefined) throw new Error('no lease agreement');
    const terminated = {
      ...agreement,
      leaseId: 'LEASE-TERMINATED',
      landlordId: 'landlord-terminated',
      terminated: true,
    };
    const active = {
      ...agreement,
      leaseId: 'LEASE-ACTIVE',
      landlordId: 'landlord-hansen',
      terminated: false,
    };
    expect(
      landlordReputationKey({
        ...state,
        leases: { agreements: [terminated, active] },
      }),
    ).toBe('landlord-hansen');
  });

  test('negative: all terminated falls back to the abstract key', () => {
    const state = base();
    const agreement = state.leases?.agreements[0];
    if (agreement === undefined) throw new Error('no lease agreement');
    expect(
      landlordReputationKey({
        ...state,
        leases: {
          agreements: [{ ...agreement, terminated: true }],
        },
      }),
    ).toBe('landlord');
  });
});

describe('equipment-share standing timing (neighbour-farmer NEW-02 / neighbour-creek NC-04)', () => {
  test('positive: lending earns nothing; an on-time return earns the credit once', () => {
    const state = base();
    const machine = state.machinery.machines[0];
    const neighbourId = state.neighbours?.[0]?.id;
    if (machine === undefined || neighbourId === undefined) {
      throw new Error('missing machine or neighbour');
    }
    const before = standingOf(state, neighbourId);
    const lent = invoke('share_equipment', state, {
      neighbourId,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(lent.code).toBe('OK');
    expect(dataOf(lent)['standingGain']).toBe(0);
    expect(standingOf(lent.state, neighbourId)).toBe(before);
    const loanId = String(dataOf(lent)['loanId']);
    // The return credit is one-shot per loan and needs the machine actually
    // lent for a full day: a same-day lend/return earns nothing.
    const nextDay: FarmState = {
      ...lent.state,
      clock: { ...lent.state.clock, day: lent.state.clock.day + 1 },
    };
    const returned = invoke('return_equipment', nextDay, { loanId });
    expect(returned.code).toBe('OK');
    expect(dataOf(returned)['standingGain']).toBe(5);
    expect(standingOf(returned.state, neighbourId)).toBe(before + 5);
    const again = invoke('return_equipment', returned.state, { loanId });
    expect(again.code).toBe('UNKNOWN_LOAN');
  });

  test('negative: an overdue return earns no standing', () => {
    const state = base();
    const machine = state.machinery.machines[0];
    const neighbourId = state.neighbours?.[0]?.id;
    if (machine === undefined || neighbourId === undefined) {
      throw new Error('missing machine or neighbour');
    }
    const lent = invoke('share_equipment', state, {
      neighbourId,
      machineId: machine.machineId,
      direction: 'lend',
    });
    const loanId = String(dataOf(lent)['loanId']);
    const late: FarmState = {
      ...lent.state,
      clock: { ...lent.state.clock, day: lent.state.clock.day + 31 },
    };
    const before = standingOf(late, neighbourId);
    const returned = invoke('return_equipment', late, { loanId });
    expect(returned.code).toBe('OK');
    expect(dataOf(returned)['overdue']).toBe(true);
    expect(dataOf(returned)['standingGain']).toBe(0);
    expect(standingOf(returned.state, neighbourId)).toBe(before);
  });
});
