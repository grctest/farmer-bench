/** Deduped acceptance regressions for crop-policy cancellation and renewal. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#midfixes-contract-insurance]]
const SEED = 'midfixes-contract-insurance';
const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function withDocuments(state: FarmState): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({
          yearIndex: state.clock.yearIndex,
          crop: 'corn',
          filedAcres: 40,
        }),
        programDocFiledKey('proof_of_loss:corn'),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** A qualifying natural event is the persisted evidence that dates a loss. */
function withLossEvent(state: FarmState, day: number): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-LOSS-${day}`,
        eventId: 'drought',
        name: 'Drought',
        day,
        yearIndex: state.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

function enrolled(): FarmState {
  const state = buildStartingState(catalog);
  const result = invoke('enroll_insurance', state, {
    policyId: 'POL-MIDFIX-1',
    insuredAcres: 20,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

describe('midfixes: crop policy status is a settlement gate', () => {
  test('cancelling a crop policy blocks a later loss report without a charge', () => {
    const cancelled = invoke('enroll_insurance', enrolled(), {
      action: 'cancel',
      policyId: 'POL-MIDFIX-1',
    });
    expect(cancelled.code).toBe('OK');
    expect(cancelled.state.insurance?.policies?.[0]?.status).toBe('cancelled');
    expect(() => assertStateInvariants(cancelled.state)).not.toThrow();
    const documented = withDocuments(cancelled.state);
    const reported = invoke('report_crop_loss', documented, {
      policyId: 'POL-MIDFIX-1',
      lossDay: 10,
    });
    expect(reported.code).toBe('PRECONDITION_FAILED');
    expect(reported.state).toBe(documented);
    const again = invoke('enroll_insurance', cancelled.state, {
      action: 'cancel',
      policyId: 'POL-MIDFIX-1',
    });
    expect(again.code).toBe('PRECONDITION_FAILED');
  });

  test('renewing restores coverage for the current crop year only', () => {
    const state = enrolled();
    const nextYear: FarmState = {
      ...state,
      clock: {
        ...state.clock,
        yearIndex: state.clock.yearIndex + 1,
        day: 10,
        ticks: (state.clock.yearIndex + 1) * 1460 + 36,
      },
    };
    const lapsed = invoke('report_crop_loss', withDocuments(nextYear), {
      policyId: 'POL-MIDFIX-1',
      lossDay: 10,
    });
    expect(lapsed.code).toBe('PRECONDITION_FAILED');
    const renewed = invoke('enroll_insurance', nextYear, {
      action: 'renew',
      policyId: 'POL-MIDFIX-1',
    });
    expect(renewed.code).toBe('OK');
    expect(renewed.state.insurance?.policies?.[0]?.coverageYearIndex).toBe(
      nextYear.clock.yearIndex,
    );
    const reported = invoke(
      'report_crop_loss',
      withLossEvent(withDocuments(renewed.state), 10),
      {
        policyId: 'POL-MIDFIX-1',
        lossDay: 10,
      },
    );
    expect(reported.code).toBe('OK');
    expect(() => assertStateInvariants(reported.state)).not.toThrow();
  });

  test('a duplicate crop policy id cannot be enrolled twice', () => {
    const duplicate = invoke('enroll_insurance', enrolled(), {
      policyId: 'POL-MIDFIX-1',
      insuredAcres: 5,
    });
    expect(duplicate.code).toBe('ALREADY_FILED');
  });
});
