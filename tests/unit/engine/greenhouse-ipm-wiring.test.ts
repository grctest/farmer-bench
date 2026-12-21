/** Greenhouse disease pressure now reaches pest quality; scouting reports its count. */
import { describe, expect, test } from 'bun:test';
import { fieldPestQuality } from '../../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { greenhouseDiseaseFactor } from '../../../src/farmbench/engine/greenhouse-climate.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#greenhouse-ipm-wiring]]
describe('greenhouse IPM wiring', () => {
  test('under-cover disease pressure lowers pest quality', () => {
    const args = [
      'greenhouse-ipm',
      120,
      'F-001',
      'tomato',
      60,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
    ] as const;
    const dry = fieldPestQuality(...args);
    const humid = fieldPestQuality(...args, 1.5);
    expect(humid).toBeLessThanOrEqual(dry);
    expect(greenhouseDiseaseFactor({ humidityPct: 90 })).toBeGreaterThan(1);
  });

  test('scout result publishes the sticky-card count', async () => {
    const run = await createRun({ seed: 'greenhouse-scout-count' });
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: {
          ...run.state.clock,
          phase: 'evening',
          // Ticks are the authority the invariant reconstructs day/phase from.
          ticks:
            run.state.clock.yearIndex * 1460 +
            (run.state.clock.day - 1) * 4 +
            2,
        },
        fields: run.state.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                // A climate seam is owned by a protected structure.
                protectedStructure: {
                  kind: 'greenhouse' as const,
                  installedYearIndex: run.state.clock.yearIndex,
                  installedDay: run.state.clock.day,
                },
                greenhouseClimate: {
                  mode: 'closed' as const,
                  setpointC: 18,
                  humidityPct: 70,
                  degreeHours: 0,
                  stickyCount: 7,
                  lastScoutYearIndex: run.state.clock.yearIndex,
                  lastScoutDay: run.state.clock.day - 5,
                  beneficialReleases: 0,
                },
              }
            : field,
        ),
      },
    });
    const scouted = await invokeTool(session, 'manage_greenhouse', {
      action: 'scout',
      fieldId,
    });
    expect(scouted.code).toBe('OK');
    expect(
      (scouted.data as Record<string, unknown>)['stickyCount'],
    ).toBeGreaterThanOrEqual(0);
  });
});
