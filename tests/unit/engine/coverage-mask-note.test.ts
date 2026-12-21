/** The persisted coverage mask detail maps to one bounded agent-facing note. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  type WorkOrderState,
  workOrderCoverageNote,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

// @lat: [[unit-engine#Engine unit tests#coverage-mask-note]]
const catalog = await loadCatalogBundle();

function orderWith(maskDetail: string | undefined): WorkOrderState {
  return {
    coverage:
      maskDetail === undefined
        ? undefined
        : ({
            cellM: 1,
            acres: 10,
            doneAcres: 5,
            maskDetail,
          } as unknown as NonNullable<WorkOrderState['coverage']>),
  } as unknown as WorkOrderState;
}

describe('coverage mask note', () => {
  test('the opening state publishes no coverage notes', () => {
    const state = buildStartingState(catalog);
    expect(
      state.workOrders.flatMap((order) => workOrderCoverageNote(order) ?? []),
    ).toEqual([]);
  });

  test('a full cell mask reports full', () => {
    expect(workOrderCoverageNote(orderWith('full'))).toEqual({
      mapState: 'full',
    });
  });

  test('each cap is named with its value', () => {
    expect(workOrderCoverageNote(orderWith('run-cap'))?.reason).toBe('run-cap');
    expect(
      workOrderCoverageNote(orderWith('run-cap'))?.capValue,
    ).toBeGreaterThan(0);
    expect(workOrderCoverageNote(orderWith('cell-cap'))?.mapState).toBe(
      'unavailable',
    );
    expect(
      workOrderCoverageNote(orderWith('unsupported-resolution'))?.reason,
    ).toBe('unsupported-resolution');
  });

  test('a legacy order without the field reports unknown, and no coverage is undefined', () => {
    expect(workOrderCoverageNote(orderWith(undefined))).toBeUndefined();
    expect(workOrderCoverageNote(orderWith('legacy-value'))?.mapState).toBe(
      'unknown',
    );
  });
});
