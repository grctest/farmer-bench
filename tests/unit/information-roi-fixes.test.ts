/** Regressions for the information-ROI audit: zoned stands, paid scouting,
 * strip-trial decisions, trial pricing, info levers and aliases. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createStripTrialRecord,
  recommendedVarietyForCrop,
  stripTrialEstimate,
  stripTrialVarietyDecision,
} from '../../src/farmbench/engine/strip-trials.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { sprayThresholdBlock } from '../../src/farmbench/tools/registry/field-work-resistance.ts';
import { listTools } from '../../src/farmbench/tools/registry.ts';

const SEED = '1';

async function stateWithZonedStand(): Promise<{
  run: Awaited<ReturnType<typeof createRun>>;
  fieldId: string;
}> {
  const run = await createRun({ seed: SEED });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('starting field missing');
  const state: FarmState = {
    ...run.state,
    fields: run.state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            zones: (candidate.zones ?? []).map((zone, index) =>
              index === 0
                ? {
                    ...zone,
                    cropStand: {
                      cropId: 'corn',
                      plantingYear: 0,
                      plantingDay: 100,
                      stage: 'vegetative',
                      gddAccrued: 200,
                    },
                  }
                : zone,
            ),
          }
        : candidate,
    ),
  };
  return { run: { ...run, state }, fieldId: field.id };
}

describe('information ROI fixes', () => {
  test('paid scout visit resolves the zone stand and publishes a weed threshold', async () => {
    const { run, fieldId } = await stateWithZonedStand();
    const session = createSession(run);
    const result = await invokeTool(session, 'scout_field_visit', {
      fieldId,
      focus: 'weed',
    });
    expect(result.code).toBe('OK');
    const observation = session.run.state.fields[0]?.scoutingHistory?.[0];
    expect(observation?.treatment).toBeDefined();
    expect(observation?.treatment?.profileId).toBe('waterhemp');
  });

  test('a free scout_field walk is pressure-only and cannot satisfy the spray gate', async () => {
    const { run, fieldId } = await stateWithZonedStand();
    const session = createSession(run);
    const walked = await invokeTool(session, 'scout_field', {
      fieldId,
    });
    expect(walked.code).toBe('OK');
    const observation = session.run.state.fields[0]?.scoutingHistory?.[0];
    expect(observation?.source).toBe('walk');
    expect(observation?.treatment).toBeNull();
    const gate = sprayThresholdBlock(
      session.run.state,
      fieldId,
      'herbicide-broadleaf',
    );
    expect(gate?.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(gate?.data['enablingTool']).toBe('scout_field_visit');
  });

  test('a fresh paid threshold on a zoned stand clears the spray gate', async () => {
    const { run, fieldId } = await stateWithZonedStand();
    const field = run.state.fields[0]!;
    const withPaid: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === fieldId
          ? {
              ...candidate,
              scoutingHistory: [
                {
                  id: 'SCOUT-PAID',
                  yearIndex: 0,
                  day: 1,
                  focus: 'weed' as const,
                  pressure: 0.6,
                  uncertainty: 0.05,
                  source: 'sensor' as const,
                  treatment: {
                    treat: true,
                    economicThreshold: 0.079,
                    currentPressure: 0.6,
                    profileId: 'waterhemp',
                  },
                },
              ],
            }
          : candidate,
      ),
    };
    expect(field.cropStand).toBeUndefined();
    expect(
      sprayThresholdBlock(withPaid, fieldId, 'herbicide-broadleaf'),
    ).toBeNull();
  });

  test('one-year strip trial publishes a low-confidence variety winner', async () => {
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0]!;
    const trial = createStripTrialRecord({
      id: 'TRIAL-1',
      field,
      cropId: 'corn',
      varietyA: 'corn_early_95rm',
      varietyB: 'corn_full_110rm',
      clock: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      durationYears: 1,
      replicates: 3,
      noiseMultiplier: 0.65,
    });
    const estimate = stripTrialEstimate(
      trial,
      { yearIndex: 0, day: 300, phase: 'morning', ticks: 1196 },
      SEED,
    );
    expect(estimate.confidence).toBe('low');
    const decision = stripTrialVarietyDecision(estimate);
    expect(decision?.varietyId).toBe('corn_full_110rm');
    expect(decision?.basis).toBe('strip_trial_low_confidence');

    const completed: FarmState = {
      ...run.state,
      stripTrials: [
        {
          id: trial.id,
          fieldId: trial.fieldId,
          cropId: trial.cropId,
          varietyId: 'corn_full_110rm',
          treatment: trial.varietyB,
          controlTreatment: trial.varietyA,
          stripAcres: 1,
          startedYearIndex: 0,
          startedDay: 1,
          completedYearIndex: 0,
          completedDay: 300,
          seasonsObserved: 1,
          status: 'complete',
        },
      ],
    };
    expect(recommendedVarietyForCrop(completed, 'corn')?.varietyId).toBe(
      'corn_full_110rm',
    );
  });

  test('orientation exposes info slice, sensor enabling tool, levers and trial pricing', async () => {
    const run = await createRun({ seed: SEED });
    const observation = buildObservation(run.state, { seed: SEED });
    expect(observation.info).toBeDefined();
    const catalogues = observation.catalogues as
      | {
          sensors?: readonly { enablingTool?: string }[];
          sensorsEnablingTool?: string;
        }
      | undefined;
    const sensors = catalogues?.sensors ?? [];
    expect(sensors[0]?.enablingTool).toBe('buy_sensor');
    expect(catalogues?.sensorsEnablingTool).toBe('buy_sensor');

    const session = createSession(run);
    const levers = await invokeTool(session, 'get_profit_levers', {});
    const leverIds = (
      (levers.data as { levers?: readonly { id: string }[] }).levers ?? []
    ).map((lever) => lever.id);
    expect(leverIds).toContain('buy_sensor');
    expect(leverIds).toContain('scout_field_visit');
    expect(leverIds).toContain('run_strip_trial');
    expect(leverIds).toContain('paid_weather_service');

    const info = await invokeTool(session, 'get_value_of_information', {});
    const data = info.data as {
      pricing?: {
        trials?: readonly { fieldId?: string; costCents: number }[];
        forecast?: { costCents?: number };
      };
    };
    expect(data.pricing?.trials?.[0]?.costCents).toBeGreaterThan(0);
    expect(data.pricing?.trials?.[0]?.fieldId).toBeDefined();
    expect(data.pricing?.forecast?.costCents).toBe(0);
  });

  test('get_trial_results accepts a fieldId filter', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    const result = await invokeTool(session, 'get_trial_results', {
      fieldId,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { trials?: readonly unknown[] }).trials).toBeArray();
  });

  test('run_strip_trial starts on the scripted corn_early crop', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    const result = await invokeTool(session, 'run_strip_trial', {
      fieldId,
      cropId: 'corn_early',
      durationYears: 1,
      replicates: 2,
    });
    expect(result.code).toBe('OK');
  });

  test('duplicate information aliases are gone and work windows forecast days', async () => {
    const names = listTools().map((tool) => tool.name);
    expect(names).not.toContain('list_sensors');
    expect(names).not.toContain('get_strip_trials');
    expect(names).not.toContain('set_marketing_plan');

    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const read = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
      days: 3,
    });
    expect(read.code).toBe('OK');
    const forecast = (read.data as { forecast?: readonly unknown[] }).forecast;
    expect(forecast?.length).toBe(3);
  });
});
