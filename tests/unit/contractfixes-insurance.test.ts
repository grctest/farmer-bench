/** Deduped acceptance regressions for the insurance-adjuster contract fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { insuranceSettlementNight } from '../../src/farmbench/engine/finance/insurance-night.ts';
import { preventedPlantingClaimKey } from '../../src/farmbench/engine/insurance-engine.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#contractfixes-insurance]]
const SEED = 'contractfixes-insurance';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function inYear(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
      phase: 'morning',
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
        phase: state.clock.phase,
        startTick: state.clock.ticks,
        expiresAtTick: state.clock.ticks + 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

function enroll(state: FarmState, acres: number): FarmState {
  const result = invoke('enroll_insurance', state, {
    policyId: 'POL-CF-1',
    insuredAcres: acres,
    coverageLevel: 0.8,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function withDocuments(state: FarmState): FarmState {
  const applications = state.programsState?.applications ?? [];
  return {
    ...state,
    programsState: {
      applications: [
        ...applications,
        `acreage_report:${state.clock.yearIndex}:corn:20`,
        `program_doc:corn:proof_of_loss:${state.clock.yearIndex}`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

describe('contractfixes: insurance notices and indemnities', () => {
  test('a repeated crop-loss report is ALREADY_FILED and leaves one notice', async () => {
    let state = withLossEvent(withDocuments(enroll(await base(), 20)), 100);
    state = inYear(state, 100);
    const first = invoke('report_crop_loss', state, {
      policyId: 'POL-CF-1',
      lossDay: 100,
    });
    expect(first.code).toBe('OK');
    const second = invoke('report_crop_loss', first.state, {
      policyId: 'POL-CF-1',
      lossDay: 100,
    });
    expect(second.code).toBe('ALREADY_FILED');
    const ids = second.state.notices.map((notice) => notice.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('a backdated report date is rejected before any claim state is written', async () => {
    const state = inYear(
      withLossEvent(withDocuments(enroll(await base(), 20)), 100),
      200,
    );
    const result = invoke('report_crop_loss', state, {
      policyId: 'POL-CF-1',
      lossDay: 100,
      reportedDay: 102,
      yearIndex: state.clock.yearIndex,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });

  test('a prevented-planting event can pay only once per policy and year', async () => {
    const eventState: FarmState = {
      ...withDocuments(enroll(await base(), 20)),
      events: [
        {
          id: 'EV-PP',
          eventId: 'drought',
          name: 'Drought',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          startTick: 0,
          expiresAtTick: 400,
          severity: 'high',
          affectedSystems: ['fields'],
        } as FarmState['events'][number],
      ],
    };
    const state = inYear(eventState, 50);
    const first = invoke('claim_prevented_planting', state, {
      policyId: 'POL-CF-1',
      eventId: 'drought',
      acres: 10,
    });
    expect(first.code).toBe('OK');
    const marker = preventedPlantingClaimKey('POL-CF-1', 'drought', 0);
    expect(first.state.programsState?.funds?.[marker]).toBe(1);
    const second = invoke('claim_prevented_planting', inYear(first.state, 51), {
      policyId: 'POL-CF-1',
      eventId: 'drought',
      acres: 10,
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('a full guarantee is not paid on an unplanted acre', async () => {
    let state = withLossEvent(withDocuments(enroll(await base(), 1)), 100);
    state = inYear(state, 100);
    const reported = invoke('report_crop_loss', state, {
      policyId: 'POL-CF-1',
      lossDay: 100,
    });
    expect(reported.code).toBe('OK');
    const clock = {
      ...reported.state.clock,
      day: 365,
      phase: 'night' as const,
      ticks: reported.state.clock.ticks + 40,
    };
    const settled = insuranceSettlementNight(
      { ...reported.state, clock },
      { clock, seed: SEED, inspectionProbability: 0 },
    );
    expect(settled.finance.cashCents).toBeLessThanOrEqual(
      reported.state.finance.cashCents,
    );
    expect(
      settled.notices.some(
        (notice) =>
          notice.code === 'INSURANCE_FRAUD' ||
          notice.code === 'INSURANCE_COVERAGE_VOID',
      ),
    ).toBe(true);
  });
});
