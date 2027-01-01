/** Regression tests for the price-forecast resolution pass and discovery surfaces. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

describe('price-forecast resolved outcomes', () => {
  test('a past-due price forecast resolves from the recorded close', async () => {
    const run = await createRun({ seed: 'v2-pff-resolve' });
    const session = createSession(run);
    const submitted = await invokeTool(session, 'submit_forecast', {
      variable: 'price',
      subjectId: 'corn',
      value: 500,
      p10: 450,
      p90: 550,
      targetDay: 3,
    });
    expect(submitted.code).toBe('OK');
    for (let step = 0; step < 4; step += 1) {
      await invokeTool(session, 'advance_one_day', {});
    }
    const records = session.run.state.forecasts ?? [];
    expect(records).toHaveLength(1);
    const record = records[0];
    expect(record?.resolvedYearIndex).toBe(0);
    expect(record?.resolvedDay).toBe(3);
    expect(typeof record?.realizedValue).toBe('number');
    expect(typeof record?.error).toBe('number');
    const observation = await invokeTool(session, 'get_observation', {});
    const forecast = (
      observation.data as {
        v6?: { forecast?: { count?: number; resolvedCount?: number } };
      }
    ).v6?.forecast;
    expect(forecast?.count).toBe(1);
    expect(forecast?.resolvedCount).toBe(1);
    const sales = (
      observation.data as {
        sales?: {
          marketing?: {
            forecasts: readonly { id: string; resolved: boolean }[];
          };
        };
      }
    ).sales;
    expect(sales?.marketing?.forecasts.length).toBe(1);
    expect(sales?.marketing?.forecasts[0]?.resolved).toBe(true);
    const calibration = await invokeTool(
      session,
      'get_forecast_calibration',
      {},
    );
    const errors = (calibration.data as { errors: readonly { id: string }[] })
      .errors;
    expect(errors.some((entry) => entry.id === record?.id)).toBe(true);
  });

  test('a future forecast stays pending until its target day closes', async () => {
    const run = await createRun({ seed: 'v2-pff-pending' });
    const session = createSession(run);
    await invokeTool(session, 'submit_forecast', {
      variable: 'price',
      subjectId: 'corn',
      value: 500,
      targetDay: 20,
    });
    await invokeTool(session, 'advance_one_day', {});
    const record = session.run.state.forecasts?.[0];
    expect(record?.resolvedYearIndex).toBeUndefined();
    expect(record?.resolvedDay).toBeUndefined();
  });

  test('get_forecast_calibration accepts includeErrors and v6 names submit_forecast', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_forecast_calibration',
    );
    expect(schema?.inputSchema['properties']).toHaveProperty('includeErrors');
    expect(findTool('submit_forecast')).toBeDefined();
  });
});
