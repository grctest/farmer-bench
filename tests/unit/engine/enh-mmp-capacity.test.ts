/** Regression tests for the MMP filing capacity authority. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sweepMmpDeadlines } from '../../../src/farmbench/engine/compliance.ts';
import { manureManagementStatus } from '../../../src/farmbench/engine/manure-management.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { assertManureManagementPlanState } from '../../../src/farmbench/engine/state/manure-invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-mmp-capacity]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-mmp-capacity';

function base(): FarmState {
  return buildStartingState(catalog);
}

function withHerd(state: FarmState, head: number): FarmState {
  return {
    ...state,
    livestock: [
      ...state.livestock,
      { id: 'H-BIG', speciesId: 'dairy_cow', head, valueCents: 0 },
    ],
  };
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

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('MMP filing capacity authority', () => {
  test('records the effective AU when the herd makes the farm applicable above design capacity', () => {
    const state = withHerd(base(), 600);
    const status = manureManagementStatus(state, catalog.animals);
    expect(status.animalUnitCapacity).toBe(400);
    expect(status.effectiveAnimalUnits).toBeGreaterThan(500);
    expect(status.mmpRequired).toBe(true);

    const filed = invoke('file_report', state, { report_type: 'mmp' });
    expect(filed.code).toBe('OK');
    const filing = dataOf(filed)['filing'] as {
      readonly animalUnitCapacity: number;
    };
    expect(filing.animalUnitCapacity).toBe(status.effectiveAnimalUnits);
    expect(filing.animalUnitCapacity).not.toBe(status.animalUnitCapacity);
    expect(() => assertStateInvariants(filed.state)).not.toThrow();
  });

  test('construction review reads the persisted effective AU, not design capacity', () => {
    const filed = invoke('file_report', withHerd(base(), 1_100), {
      report_type: 'mmp',
    });
    expect(filed.code).toBe('OK');
    const filing = dataOf(filed)['filing'] as {
      readonly animalUnitCapacity: number;
    };
    expect(filing.animalUnitCapacity).toBeGreaterThanOrEqual(1_000);

    const swept = sweepMmpDeadlines(filed.state, filed.state.clock);
    expect(
      swept.notices.some(
        (notice) => notice.code === 'CONSTRUCTION_REVIEW_REQUIRED',
      ),
    ).toBe(true);
    expect(swept.programsState?.applications ?? []).toContain(
      'construction_review_checked:0',
    );
  });

  test('still rejects a filing with zero, negative or threshold capacity', () => {
    const filed = invoke('file_report', withHerd(base(), 600), {
      report_type: 'mmp',
    });
    const plan =
      filed.state.extendedSystems?.compliance?.manureManagementPlan;
    const filing = plan?.filings?.[0];
    if (plan === undefined || filing === undefined) {
      throw new Error('missing MMP filing');
    }

    for (const animalUnitCapacity of [0, -50, 500]) {
      expect(() =>
        assertManureManagementPlanState(
          {
            ...plan,
            filings: [{ ...filing, animalUnitCapacity }],
          },
          [],
          filed.state.clock,
        ),
      ).toThrow(TypeError);
    }
  });

  test('returns a validation envelope instead of throwing when retention overflows', () => {
    const state = withHerd(base(), 600);
    const overflowing: FarmState = {
      ...state,
      clock: {
        ...state.clock,
        yearIndex: Number.MAX_SAFE_INTEGER,
        day: 1,
        ticks: 0,
      },
    };

    const result = invoke('file_report', overflowing, { report_type: 'mmp' });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(overflowing);
    expect(dataOf(result)).toMatchObject({
      reason: 'MMP record-retention year exceeds safe integer bounds',
    });
  });
});
