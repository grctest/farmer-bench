/** Regression coverage for the four-phase-clock farmer audit fixes. */
import { describe, expect, test } from 'bun:test';
import { TICKS_PER_CROP_YEAR } from '../../src/farmbench/core/calendar.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { parseSleepRequest } from '../../src/farmbench/runner/phase-controller.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

describe('four-phase clock extra readiness', () => {
  test('end_day advertises its reflection-only contract', () => {
    const description = findTool('end_day')?.description ?? '';
    expect(description).toContain('Reflection');
    expect(description).toContain('NOT_IN_REFLECTION');
    expect(description).toContain('advance_one_day');
  });

  test('end_day outside reflection hints advance_one_day, which advances a full day', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'end_day');
    expect(rejected.code).toBe('NOT_IN_REFLECTION');
    expect((rejected.data as Record<string, unknown>)['enablingTool']).toBe(
      'advance_one_day',
    );
    const advanced = await invokeTool(session, 'advance_one_day');
    expect(advanced.code).toBe('OK');
    expect(session.run.state.clock.ticks).toBe(4);
    expect(session.run.state.clock.phase).toBe('morning');
  });

  test('observation publishes crop-year progress and the attempt horizon', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run, undefined, undefined, {
      horizonEndAbsoluteDay: 365,
    });
    const result = await invokeTool(session, 'get_observation');
    expect(result.code).toBe('OK');
    const horizon = (result.data as Record<string, unknown>)['horizon'] as
      | Record<string, unknown>
      | undefined;
    expect(horizon).toBeDefined();
    expect(horizon?.['ticksPerCropYear']).toBe(TICKS_PER_CROP_YEAR);
    expect(horizon?.['ticksRemainingInYear']).toBe(TICKS_PER_CROP_YEAR);
    expect(horizon?.['horizonEndAbsoluteDay']).toBe(365);
    expect(horizon?.['horizonTicksRemaining']).toBe(365 * 4);

    await invokeTool(session, 'end_phase');
    const next = await invokeTool(session, 'get_observation');
    const nextHorizon = (next.data as Record<string, unknown>)['horizon'] as
      | Record<string, unknown>
      | undefined;
    expect(nextHorizon?.['ticksRemainingInYear']).toBe(TICKS_PER_CROP_YEAR - 1);
    expect(nextHorizon?.['horizonTicksRemaining']).toBe(365 * 4 - 1);
  });

  test('wake_in_days=1 simulates a full day rather than one phase', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    expect(parseSleepRequest({ wake_in_days: 1 })?.wakeInDays).toBe(1);
    const result = await invokeTool(session, 'end_phase', {
      wake_in_days: 1,
      interrupt: 'none',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.clock.ticks).toBe(4);
    expect(session.run.state.clock.phase).toBe('morning');
  });
});
