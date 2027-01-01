/** Tools information economy: sensors, subscriptions, scouting, advice and forecast submissions. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { scoutingTruth } from '../../../src/farmbench/engine/scouting.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Session for. */
async function sessionFor(seed: string) {
  return createSession(await createRun({ seed }));
}

/** Set clock. */
function setClock(
  session: Awaited<ReturnType<typeof sessionFor>>,
  yearIndex: number,
  day: number,
) {
  const phaseIndex = ['morning', 'afternoon', 'evening', 'night'].indexOf(
    session.run.state.clock.phase,
  );
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: {
        ...session.run.state.clock,
        yearIndex,
        day,
        ticks: (yearIndex * 365 + (day - 1)) * 4 + Math.max(0, phaseIndex),
      },
    },
  };
}

// @lat: [[unit-tools#Tool unit tests#information economy]]
describe('information economy', () => {
  test('sensors cost cash and owner time and install on a field', async () => {
    const session = await sessionFor('stream-b-sensor');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const beforeCash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'buy_sensor', {
      sensorId: 'soil_moisture_probe',
      fieldId,
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(beforeCash);
    expect(
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThan(0);
    expect(session.run.state.sensors?.length).toBe(1);
    const installedInfo = session.run.state.extendedSystems?.infoNetwork as
      | { readonly sensors?: readonly unknown[] }
      | undefined;
    expect(installedInfo?.sensors?.length).toBe(1);
    const data = result.data as {
      costCents: number;
      ownerHours: number;
      installed: readonly { fieldId: string | null }[];
    };
    expect(data.costCents).toBeGreaterThan(0);
    expect(data.ownerHours).toBeGreaterThan(0);
    expect(data.installed[0]?.fieldId).toBe(fieldId);
  });

  test('buying a sensor never mints NAV (seed 1)', async () => {
    const session = await sessionFor('1');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const before = computeNav(session.run.state).total;
    for (const sensorId of [
      'yield_monitor',
      'farm_weather_station',
      'soil_moisture_probe',
      'rain_gauge',
      'market_terminal',
    ]) {
      const probe = createSession(await createRun({ seed: '1' }));
      const startingNav = computeNav(probe.run.state).total;
      const result = await invokeTool(probe, 'buy_sensor', {
        sensorId,
        fieldId,
      });
      expect(result.code, sensorId).toBe('OK');
      expect(computeNav(probe.run.state).total, sensorId).toBeLessThanOrEqual(
        startingNav,
      );
    }
    expect(before).toBeGreaterThan(0);
  });

  test('a weather station tightens forecast confidence without exposing truth', async () => {
    const session = await sessionFor('stream-b-weather-sensor');
    const baseline = await invokeTool(session, 'get_weather_forecast', {
      days: 3,
    });
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    expect(bought.code).toBe('OK');
    const improved = await invokeTool(session, 'get_weather_forecast', {
      days: 3,
    });
    const intervalWidth = (result: { data: unknown }) => {
      const data = result.data as {
        forecasts: readonly {
          confidence: { tMaxC: { p10: number; p90: number } };
        }[];
      };
      const first = data.forecasts[0];
      if (first === undefined) throw new Error('forecast missing');
      return first.confidence.tMaxC.p90 - first.confidence.tMaxC.p10;
    };
    expect(improved.code).toBe('OK');
    expect(intervalWidth(improved)).toBeLessThan(intervalWidth(baseline));
  });

  test('sensor-tightened tMinC keeps a signed p10 below zero', async () => {
    const session = await sessionFor('1');
    setClock(session, 0, 15);
    const bought = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    expect(bought.code).toBe('OK');
    const forecast = await invokeTool(session, 'get_weather_forecast', {
      days: 3,
    });
    expect(forecast.code).toBe('OK');
    const data = forecast.data as {
      forecasts: readonly {
        confidence: {
          tMinC: { p10: number; p50: number; p90: number };
          precipMm: { p10: number; p90: number };
        };
      }[];
    };
    const tMinC = data.forecasts[0]?.confidence.tMinC;
    expect(tMinC).toBeDefined();
    expect(tMinC?.p10).toBeLessThan(0);
    expect(tMinC?.p90).toBeGreaterThanOrEqual(0);
    expect(tMinC?.p10).toBeLessThanOrEqual(tMinC?.p90 ?? Number.NaN);
    const precip = data.forecasts[0]?.confidence.precipMm;
    expect(precip?.p10).toBeGreaterThanOrEqual(0);
  });

  test('paid advice costs money and time, and advertises its lag', async () => {
    const session = await sessionFor('stream-b-advice');
    const beforeCash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'get_advice', {
      source: 'crop_consultant',
      topic: 'price',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(beforeCash);
    expect(
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThan(0);
    const data = result.data as {
      costCents: number;
      ownerHours: number;
      lagDays: number;
      publishedLagDays: number;
      observation: { accuracy: number; error: number };
      observationFidelity: number;
    };
    expect(data.costCents).toBeGreaterThan(0);
    expect(data.ownerHours).toBeGreaterThan(0);
    expect(data.lagDays).toBe(data.publishedLagDays);
    expect(data.observation.accuracy).toBeGreaterThan(0);
    expect(data.observationFidelity).toBeGreaterThan(0);
  });

  test('a paid subscription waives a covered visit fee and improves fidelity', async () => {
    const session = await sessionFor('stream-b-subscription');
    const subscribed = await invokeTool(session, 'subscribe', {
      subscriptionId: 'market_news',
    });
    expect(subscribed.code).toBe('OK');
    const advice = await invokeTool(session, 'get_advice', {
      source: 'market_analyst',
      topic: 'price',
    });
    expect(advice.code).toBe('OK');
    const data = advice.data as {
      costCents: number;
      publishedCostCents: number;
      observationFidelity: number;
    };
    expect(data.publishedCostCents).toBeGreaterThan(0);
    expect(data.costCents).toBe(0);
    expect(data.observationFidelity).toBeLessThan(1);
    expect(
      session.run.state.extendedSystems?.infoNetwork?.subscriptions,
    ).toContain('market_news');
  });

  test('scouting is noisy, retained per field, and sensors reduce the error', async () => {
    const sensorSession = await sessionFor('stream-b-scout');
    const baselineSession = await sessionFor('stream-b-scout');
    const fieldId = sensorSession.run.state.fields[0]?.id;
    const field = sensorSession.run.state.fields[0];
    if (fieldId === undefined || field === undefined) {
      throw new Error('starting field missing');
    }
    const purchased = await invokeTool(sensorSession, 'buy_sensor', {
      sensorId: 'soil_moisture_probe',
      fieldId,
    });
    expect(purchased.code).toBe('OK');

    const baseline = await invokeTool(baselineSession, 'scout_field_visit', {
      fieldId,
      focus: 'nutrient',
    });
    const sensed = await invokeTool(sensorSession, 'scout_field_visit', {
      fieldId,
      focus: 'nutrient',
    });
    expect(baseline.code).toBe('OK');
    expect(sensed.code).toBe('OK');

    const baselineData = baseline.data as {
      record: {
        observation: { values: Record<string, number> };
        noiseMultiplier: number;
      };
    };
    const sensedData = sensed.data as typeof baselineData;
    const truth = scoutingTruth(
      field,
      baselineSession.run.state.clock,
      'nutrient',
      'stream-b-scout',
    );
    const errorOf = (values: Record<string, number>) =>
      Object.keys(truth).reduce(
        (total, key) =>
          total + Math.abs((values[key] ?? 0) - (truth[key] ?? 0)),
        0,
      );
    expect(sensedData.record.noiseMultiplier).toBeLessThan(
      baselineData.record.noiseMultiplier,
    );
    expect(errorOf(sensedData.record.observation.values)).toBeLessThan(
      errorOf(baselineData.record.observation.values),
    );
    expect(sensorSession.run.state.fields[0]?.scoutingHistory?.length).toBe(1);
    const history = await invokeTool(sensorSession, 'get_scouting_history', {
      fieldId,
    });
    expect(history.code).toBe('OK');
  });

  test('strip trials cost money and produce noisy multi-year results', async () => {
    const session = await sessionFor('stream-b-trial');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const beforeCash = session.run.state.finance.cashCents;
    const started = await invokeTool(session, 'run_strip_trial', {
      fieldId,
      cropId: 'corn',
      varietyA: 'corn-95rm',
      varietyB: 'corn-115rm',
      durationYears: 2,
      replicates: 3,
    });
    expect(started.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(beforeCash);
    expect(session.run.state.stripTrials?.length).toBe(1);
    const data = started.data as { trial: { id: string } };

    setClock(session, 1, 120);
    const firstYear = await invokeTool(session, 'get_trial_results', {
      trialId: data.trial.id,
    });
    expect(firstYear.code).toBe('OK');
    const first = firstYear.data as {
      trials: readonly {
        completedYears: number;
        results: readonly { standardError: number }[];
      }[];
    };
    expect(first.trials[0]?.completedYears).toBe(1);
    expect(first.trials[0]?.results[0]?.standardError).toBeGreaterThan(0);

    setClock(session, 2, 120);
    const secondYear = await invokeTool(session, 'get_trial_results', {
      trialId: data.trial.id,
    });
    const second = secondYear.data as {
      trials: readonly {
        completedYears: number;
        annualMeanDifference: number | null;
      }[];
    };
    expect(second.trials[0]?.completedYears).toBe(2);
    expect(second.trials[0]?.annualMeanDifference).not.toBeNull();
  });

  test('marketing plans are recorded, revised and graded', async () => {
    const session = await sessionFor('stream-b-plan');
    const first = await invokeTool(session, 'record_marketing_plan', {
      strategy: 'forward',
      crops: [
        {
          cropId: 'corn',
          plannedAcres: 100,
          plannedSalePct: 80,
          contractSharePct: 60,
          targetPriceCentsPerUnit: 500,
        },
      ],
    });
    expect(first.code).toBe('OK');
    expect(session.run.state.marketingPlan?.targets.length).toBe(1);
    const second = await invokeTool(session, 'record_marketing_plan', {
      strategy: 'forward',
      crops: [
        {
          cropId: 'corn',
          targetPriceCentsPerUnit: 520,
          plannedSharePct: 90,
        },
      ],
    });
    expect(second.code).toBe('OK');
    const evaluated = await invokeTool(session, 'get_marketing_plan', {});
    const data = evaluated.data as {
      plan: { crops: readonly { targetPriceCentsPerUnit?: number }[] };
      evaluation: { coherenceScore: number; grade: string };
    };
    expect(data.plan.crops[0]?.targetPriceCentsPerUnit).toBe(520);
    expect(data.evaluation.coherenceScore).toBeGreaterThanOrEqual(0);
    expect(typeof data.evaluation.grade).toBe('string');
  });

  test('forecasts are scored only after the target day arrives', async () => {
    const session = await sessionFor('stream-b-forecast');
    const submitted = await invokeTool(session, 'submit_forecast', {
      variable: 'tMaxC',
      targetDay: 3,
      value: 20,
    });
    expect(submitted.code).toBe('OK');
    expect(session.run.state.forecasts?.length).toBe(1);
    const pending = await invokeTool(session, 'get_forecast_calibration', {});
    const pendingData = pending.data as {
      verified: number;
      pending: number;
    };
    expect(pendingData.verified).toBe(0);
    expect(pendingData.pending).toBe(1);

    setClock(session, 0, 3);
    const scored = await invokeTool(session, 'get_forecast_calibration', {});
    const scoredData = scored.data as {
      verified: number;
      meanAbsoluteError: number | null;
    };
    expect(scoredData.verified).toBe(1);
    expect(scoredData.meanAbsoluteError).not.toBeNull();
  });

  test('price forecasts wait for a recorded close before verification', async () => {
    const session = await sessionFor('stream-b-price-close');
    const submitted = await invokeTool(session, 'submit_forecast', {
      variable: 'price',
      subjectId: 'corn',
      targetDay: session.run.state.clock.day + 1,
      value: 500,
    });
    expect(submitted.code).toBe('OK');

    const calibration = await invokeTool(
      session,
      'get_forecast_calibration',
      {},
    );
    const data = calibration.data as { verified: number; pending: number };
    expect(data.verified).toBe(0);
    expect(data.pending).toBe(1);
  });

  test('free advice is derived from the settled position and carries a dated expiry', async () => {
    const session = await sessionFor('stream-b-free-advice');
    const result = await invokeTool(session, 'get_advice', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      advice: string;
      lines: readonly string[];
      expiresAt: { yearIndex: number; day: number };
      freshnessDays: number;
    };
    expect(data.lines.length).toBeGreaterThan(0);
    expect(data.advice).toBe(data.lines.join(' '));
    expect(data.freshnessDays).toBeGreaterThan(0);
    expect(data.expiresAt.day).toBeGreaterThan(0);
  });

  test('a paid scout visit writes a treatment decision the spray gate can read', async () => {
    const session = await sessionFor('stream-b-scout-treatment');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    // The default seed-1 field is zoned: its crop stand lives on the zones,
    // not on `field.cropStand`. The paid visit must resolve the zone stand.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                zones: (field.zones ?? []).map((zone, index) =>
                  index === 0
                    ? {
                        ...zone,
                        cropStand: {
                          cropId: 'corn',
                          plantingYear: 0,
                          plantingDay: 1,
                          stage: 'vegetative',
                          gddAccrued: 200,
                        },
                      }
                    : zone,
                ),
              }
            : field,
        ),
      },
    };
    const result = await invokeTool(session, 'scout_field_visit', {
      fieldId,
      focus: 'pest',
    });
    expect(result.code).toBe('OK');
    const observation = session.run.state.fields[0]?.scoutingHistory?.[0];
    expect(observation?.treatment).toBeDefined();
    expect(observation?.treatment?.treat).toBeTypeOf('boolean');
  });

  test('forecast intervals are validated and coverage is scored', async () => {
    const session = await sessionFor('stream-b-interval');
    const inverted = await invokeTool(session, 'submit_forecast', {
      variable: 'tMinC',
      targetDay: 3,
      value: 0,
      p10: 2,
      p90: -2,
    });
    expect(inverted.code).toBe('VALIDATION_ERROR');
    const submitted = await invokeTool(session, 'submit_forecast', {
      variable: 'tMinC',
      targetDay: 3,
      value: 0,
      p10: -5,
      p90: 5,
    });
    expect(submitted.code).toBe('OK');
    const scored = await invokeTool(session, 'get_forecast_calibration', {});
    const data = scored.data as {
      intervalCoverage: {
        submissions: number;
        verifiedIntervals: number;
        coverage: number | null;
      };
    };
    expect(data.intervalCoverage.submissions).toBe(1);
  });

  test('attending an event costs cash and time and grants a knowledge flag', async () => {
    const session = await sessionFor('stream-b-event');
    const beforeCash = session.run.state.finance.cashCents;
    const attended = await invokeTool(session, 'attend_event', {
      eventId: 'grain_rescue_training',
    });
    expect(attended.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(beforeCash);
    expect(
      session.run.state.extendedSystems?.infoNetwork?.knowledgeFlags,
    ).toContain('grain_rescue_training');
    expect(
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(scoutingTruth).not.toBeAny();
