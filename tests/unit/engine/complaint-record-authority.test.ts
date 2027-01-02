/** Complaint record authority: persisted kind/magnitude outrank caller values. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  complaintRecords,
  complaintStandingDelta,
  driftBufferMitigationFactor,
  driftComplaintRisk,
  findComplaintRecord,
  MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR,
} from '../../../src/farmbench/engine/community.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#complaint-record-authority]]
const catalog = await loadCatalogBundle();
const SEED = 'complaint-record-authority';
const HANSEN = 'neighbour-hansen';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  const payload: unknown = (result as { data: unknown }).data;
  return payload as Record<string, unknown>;
}

/** A real field id from the starting state: a state-record evidence citation. */
function fieldEvidence(): string {
  const state = starter();
  return state.fields[0]?.id ?? '';
}

function hansen(state: FarmState) {
  const neighbour = state.neighbours?.find((entry) => entry.id === HANSEN);
  if (neighbour === undefined) throw new Error('missing Hansen neighbour');
  return neighbour;
}

function withNotice(
  state: FarmState,
  notice: {
    id: string;
    code: string;
    message: string;
    neighbourId?: string;
  },
): FarmState {
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        neighbourId: HANSEN,
        ...notice,
      },
    ],
  };
}

describe('persisted complaint kind outranks the caller', () => {
  test('an odour notice answered as drift restores the odour debit', () => {
    const state = withNotice(starter(), {
      id: 'NOTICE-ODOUR-AUTHORITY',
      code: 'COMPLAINT_ODOUR',
      message: 'Hansen filed an odour complaint',
    });
    const before = hansen(state).standing;
    const result = invoke('respond_to_complaint', state, {
      complaintId: 'NOTICE-ODOUR-AUTHORITY',
      kind: 'drift',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const odourDebit = Math.abs(complaintStandingDelta('odour'));
    expect(data['kind']).toBe('odour');
    expect(data['ignoredArgs']).toEqual({ kind: 'drift' });
    expect(data['standingDebit']).toBe(odourDebit);
    expect(data['standingRestored']).toBe(Math.min(12, odourDebit));
    expect(data['costCents']).toBe(Math.max(100, odourDebit * 100));
    expect(hansen(result.state).standing).toBe(
      Math.min(100, before + Math.min(12, odourDebit)),
    );
    expect(
      result.state.notices.some(
        (notice) => notice.id === 'NOTICE-ODOUR-AUTHORITY',
      ),
    ).toBe(false);
  });

  test('a generic event notice resolves its kind from the persisted message', () => {
    const state = withNotice(starter(), {
      id: 'NOTICE-COMPLAINT-EVENT-ODOUR',
      code: 'COMMUNITY_COMPLAINT',
      message: 'Hansen filed a odour complaint (magnitude 0.5)',
    });
    const result = invoke('respond_to_complaint', state, {
      complaintId: 'NOTICE-COMPLAINT-EVENT-ODOUR',
      kind: 'drift',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['kind']).toBe('odour');
    expect(dataOf(result)['ignoredArgs']).toEqual({ kind: 'drift' });
  });

  test('a persisted record supplies kind and magnitude and is consumed once', () => {
    const filed = invoke('file_complaint', starter(), {
      neighbourId: HANSEN,
      kind: 'odour',
      magnitude: 1.5,
      evidence: fieldEvidence(),
    });
    const recordId = dataOf(filed)['recordId'] as string;
    const before = hansen(filed.state).standing;
    const result = invoke('respond_to_complaint', filed.state, {
      complaintId: recordId,
      kind: 'drift',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const odourDebit = Math.abs(complaintStandingDelta('odour', 1.5));
    expect(data['kind']).toBe('odour');
    expect(data['magnitude']).toBe(1.5);
    expect(data['ignoredArgs']).toEqual({ kind: 'drift' });
    expect(data['standingDebit']).toBe(odourDebit);
    expect(hansen(result.state).standing).toBe(
      Math.min(100, before + Math.min(12, odourDebit)),
    );
    expect(findComplaintRecord(result.state, recordId)).toBeUndefined();
    const replay = invoke('respond_to_complaint', result.state, {
      complaintId: recordId,
    });
    expect(replay.code).toBe('UNKNOWN_NOTICE');
  });

  test('an unknown id still refuses without a persisted record or notice', () => {
    const state = starter();
    const result = invoke('respond_to_complaint', state, {
      complaintId: 'NOTICE-DOES-NOT-EXIST',
      kind: 'noise',
    });
    expect(result.code).toBe('UNKNOWN_NOTICE');
    expect(result.state).toBe(state);
  });
});

describe('complaints append bounded, addressable records', () => {
  test('two filings append two distinct records and a replay appends none', () => {
    const state = starter();
    const first = invoke('file_complaint', state, {
      neighbourId: HANSEN,
      kind: 'drift',
      magnitude: 1,
    });
    const second = invoke('file_complaint', first.state, {
      neighbourId: HANSEN,
      kind: 'odour',
      magnitude: 1.2,
      evidence: fieldEvidence(),
    });
    const firstId = dataOf(first)['recordId'] as string;
    const secondId = dataOf(second)['recordId'] as string;
    expect(firstId).not.toBe(secondId);
    expect(complaintRecords(second.state)).toHaveLength(2);
    expect(complaintRecords(second.state).map((record) => record.id)).toEqual([
      firstId,
      secondId,
    ]);
    expect(hansen(second.state).complaints).toBe(hansen(state).complaints + 2);

    const replay = invoke('file_complaint', second.state, {
      neighbourId: HANSEN,
      kind: 'drift',
      magnitude: 1,
    });
    expect(replay.code).toBe('OK');
    expect(dataOf(replay)['replayed']).toBe(true);
    expect(dataOf(replay)['appliedStandingDelta']).toBe(0);
    expect(complaintRecords(replay.state)).toHaveLength(2);
    expect(hansen(replay.state).complaints).toBe(
      hansen(second.state).complaints,
    );
    expect(hansen(replay.state).standing).toBe(hansen(second.state).standing);
  });

  test('the same kind at a different magnitude is a distinct record', () => {
    const first = invoke('file_complaint', starter(), {
      neighbourId: HANSEN,
      kind: 'drift',
      magnitude: 1,
    });
    const second = invoke('file_complaint', first.state, {
      neighbourId: HANSEN,
      kind: 'drift',
      magnitude: 1.4,
    });
    expect(dataOf(first)['recordId']).not.toBe(dataOf(second)['recordId']);
    expect(complaintRecords(second.state)).toHaveLength(2);
  });

  test('records survive canonical reload and keep invariants valid', () => {
    const filed = invoke('file_complaint', starter(), {
      neighbourId: HANSEN,
      kind: 'noise',
      magnitude: 0.8,
    });
    assertStateInvariants(filed.state);
    const reloaded = JSON.parse(JSON.stringify(filed.state)) as FarmState;
    expect(complaintRecords(reloaded).map((record) => record.id)).toEqual(
      complaintRecords(filed.state).map((record) => record.id),
    );
  });

  test('the record window is bounded per neighbour', () => {
    let state = starter();
    const kinds = ['drift', 'odour', 'runoff', 'noise'] as const;
    for (
      let index = 0;
      index < MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR + 4;
      index++
    ) {
      state = {
        ...state,
        clock: { ...state.clock, day: (index % 365) + 1 },
      };
      const result = invoke('file_complaint', state, {
        neighbourId: HANSEN,
        kind: kinds[index % kinds.length],
        magnitude: 0.5 + (index % 10) / 10,
        evidence: fieldEvidence(),
      });
      state = result.state;
    }
    expect(complaintRecords(state)).toHaveLength(
      MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR,
    );
  });
});

describe('drift risk prices the planned buffer', () => {
  test('a larger buffer lowers the advisory risk while no buffer is neutral', () => {
    const neighbour = hansen(starter());
    const cropId = neighbour.cropId;
    const weather = { windMs: 6, windDirectionDeg: 180 };
    const noBuffer = driftComplaintRisk(
      { neighbours: [neighbour] },
      weather,
      cropId,
      0,
    );
    const buffered = driftComplaintRisk(
      { neighbours: [neighbour] },
      weather,
      cropId,
      250,
    );
    expect(noBuffer).toBeGreaterThan(0);
    expect(buffered).toBeLessThan(noBuffer);
    expect(driftBufferMitigationFactor(0, 100)).toBe(1);
    expect(driftBufferMitigationFactor(50, 100)).toBeLessThan(1);
    expect(driftBufferMitigationFactor(100, 100)).toBe(
      driftBufferMitigationFactor(400, 100),
    );
  });

  test('no neighbours stays zero and unknown wind keeps half alignment', () => {
    expect(
      driftComplaintRisk({ neighbours: [] }, { windMs: 8 }, undefined, 100),
    ).toBe(0);
    const neighbour = hansen(starter());
    const unknown = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 6 },
      neighbour.cropId,
    );
    const downwind = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 6, windDirectionDeg: 180 },
      neighbour.cropId,
    );
    const upwind = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 6, windDirectionDeg: 0 },
      neighbour.cropId,
    );
    expect(unknown).toBeGreaterThan(upwind);
    expect(unknown).toBeLessThan(downwind);
  });

  test('get_drift_risk threads bufferM and echoes a clamped caller value', () => {
    const plain = invoke('get_drift_risk', starter(), {});
    const buffered = invoke('get_drift_risk', starter(), { bufferM: 200 });
    expect(dataOf(buffered)['bufferM']).toBe(200);
    expect(dataOf(buffered)['bufferApplied']).toBe(true);
    expect(String(dataOf(buffered)['bufferCompliance'])).toContain(
      'label gate',
    );
    expect(dataOf(buffered)['driftComplaintRisk']).toBeLessThan(
      dataOf(plain)['driftComplaintRisk'] as number,
    );
    const clamped = invoke('get_drift_risk', starter(), { bufferM: -5 });
    expect(dataOf(clamped)['bufferM']).toBe(0);
    expect(dataOf(clamped)['ignoredArgs']).toMatchObject({ bufferM: -5 });
  });
});
