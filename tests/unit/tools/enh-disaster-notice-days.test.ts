/** The 30-day disaster notice is enforced from the persisted filing and clock. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import {
  DISASTER_AID_DOCUMENT_IDS,
  recordAidFiling,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import { acreageReportKey } from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-disaster-notice-days]]
const catalog = await loadCatalogBundle();
const EVENT = 'drought';
const ACRES = 10;

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

/** Clock on `day` with tick arithmetic the event window agrees with. */
function clockOnDay(state: FarmState, day: number): FarmState['clock'] {
  return { ...state.clock, day, ticks: (day - 1) * PHASES_PER_DAY };
}

/** Event record covering the whole crop year so the loss day is linkable. */
function droughtEvent(day: number): FarmState['events'][number] {
  return {
    id: `EV-${EVENT}`,
    eventId: EVENT,
    name: EVENT,
    day,
    yearIndex: 0,
    phase: 'morning',
    startTick: 0,
    expiresAtTick: 365 * PHASES_PER_DAY,
    severity: 'medium',
    affectedSystems: ['agronomy'],
  };
}

/**
 * State on `clockDay` with a live event, both disaster prerequisites and a
 * persisted filing anchored to `lossDay`.
 */
function disasterState(lossDay: number, clockDay: number): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const clock = clockOnDay(base, clockDay);
  const withEvent: FarmState = {
    ...base,
    clock,
    events: [...base.events, droughtEvent(clockDay)],
    programsState: {
      applications: [
        acreageReportKey({
          yearIndex: clock.yearIndex,
          crop: 'corn',
          filedAcres: 40,
          filedDay: 1,
        }),
      ],
      funds: {},
    },
    insurance: {
      policies: [
        createInsurancePolicy({
          policyId: 'POL-NOTICE',
          coverageLevel: 0.8,
          unitStructure: 'basic',
          fields: [field.id],
          insuredAcres: ACRES,
          aph: 180,
          projectedPriceCents: 460,
          premiumRate: 0.05,
          subsidyPct: 0.6,
        }),
      ],
    },
  };
  return recordAidFiling(withEvent, {
    eventId: EVENT,
    yearIndex: clock.yearIndex,
    lossDay,
    acres: ACRES,
    documents: [...DISASTER_AID_DOCUMENT_IDS],
  });
}

/** Invokes the public feed claim and returns its envelope. */
function claim(
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool('claim_disaster_aid');
  if (tool === undefined) {
    throw new Error('claim_disaster_aid is not registered');
  }
  return tool.invoke(state, {
    kind: 'feed',
    eventId: EVENT,
    acres: ACRES,
    filedDocuments: [...DISASTER_AID_DOCUMENT_IDS],
    ...args,
  }) as ToolResult;
}

/** Tool result data as a record for field assertions. */
function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('disaster aid notice days', () => {
  test('a timely claim from the event day pays', () => {
    const state = disasterState(10, 10);
    const result = claim(state);
    expect(result.code).toBe('OK');
    expect(dataOf(result)['paymentCents']).toBeGreaterThan(0);
    expect(result.state.scheduled).toHaveLength(state.scheduled.length + 1);
  });

  test('caller reportedDay is ignored and echoed', () => {
    const state = disasterState(10, 12);
    const result = claim(state, { reportedDay: 200 });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toContain('reportedDay');
  });

  test('a timely filing stays timely after the clock advances', () => {
    const filed = disasterState(10, 12);
    const later: FarmState = { ...filed, clock: clockOnDay(filed, 60) };
    const result = claim(later);
    expect(result.code).toBe('OK');
    expect(dataOf(result)['filedDay']).toBe(12);
  });

  test('a caller reportedDay cannot bypass the 30-day notice window', () => {
    const state = disasterState(10, 60);
    const result = claim(state, { reportedDay: 20 });
    expect(result.code).toBe('DEADLINE_PASSED');
    expect(result.state).toBe(state);
  });

  test('a caller claiming day 0 cannot bypass the 30-day notice window', () => {
    const state = disasterState(10, 60);
    const result = claim(state, { reportedDay: 0 });
    expect(result.code).not.toBe('OK');
    expect(result.state).toBe(state);
  });

  test('a late claim is refused from the real clock difference', () => {
    const state = disasterState(10, 60);
    const result = claim(state);
    expect(result.code).toBe('DEADLINE_PASSED');
  });

  test('a loss day beyond the clock is refused', () => {
    const state = disasterState(70, 60);
    const result = claim(state, { reportedDay: 70 });
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('the filing tool persists the clock day and refuses a future loss', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: clockOnDay(base, 12),
      events: [...base.events, droughtEvent(12)],
    };
    const file = findTool('file_disaster_aid_documents');
    if (file === undefined) {
      throw new Error('file_disaster_aid_documents is not registered');
    }
    const filed = file.invoke(state, {
      eventId: EVENT,
      lossDay: 10,
      acres: ACRES,
      documents: [...DISASTER_AID_DOCUMENT_IDS],
      filedDay: 200,
    }) as ToolResult;
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['filedDay']).toBe(12);
    const future = file.invoke(state, {
      eventId: EVENT,
      lossDay: 20,
      acres: ACRES,
      documents: [...DISASTER_AID_DOCUMENT_IDS],
    }) as ToolResult;
    expect(future.code).toBe('VALIDATION_ERROR');
  });
});
