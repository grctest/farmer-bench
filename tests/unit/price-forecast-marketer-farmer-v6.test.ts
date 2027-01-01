/** Regression tests for the price-forecast marketer farmer v6 findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { createMarketState } from '../../src/farmbench/engine/markets.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
  toolAcceptsDryRun,
} from '../../src/farmbench/tools/registry.ts';
import { REAL_TOOL_PERSONA_LENSES } from '../../src/farmbench/validity/persona-lanes.ts';
import { RUNTIME_REPROBE_SEAMS } from '../../src/farmbench/validity/runtime-reprobe.ts';

const tool = (name: string) => {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
};

describe('PFM-04 same-day forecast targets', () => {
  test('same-day target is rejected while tomorrow still validates', async () => {
    const run = await createRun({ seed: 'v6-pfm04' });
    const session = createSession(run);
    const day = session.run.state.clock.day;
    const sameDay = await invokeTool(session, 'submit_forecast', {
      variable: 'price',
      subjectId: 'corn',
      targetDay: day,
      value: 500,
    });
    expect(sameDay.code).toBe('VALIDATION_ERROR');
    const nextDay = await invokeTool(session, 'submit_forecast', {
      variable: 'price',
      subjectId: 'corn',
      targetDay: day + 1,
      value: 500,
    });
    expect(nextDay.code).toBe('OK');
  });
});

describe('PFM-09 forecast id after the retention cap', () => {
  test('the monotonic sequence survives 400 retained rows', async () => {
    const run = await createRun({ seed: 'v6-pfm09' });
    const submissions = Array.from({ length: 400 }, (_, index) => ({
      id: `FC-0-1-${index + 1}`,
      submittedAt: { yearIndex: 0, day: 1 },
      targetYearIndex: 0,
      targetDay: 300,
      variable: 'tMaxC' as const,
      value: 10,
    }));
    const state = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        infoNetwork: {
          ...(run.state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          forecastSubmissions: submissions,
        },
      },
    };
    const result = tool('submit_forecast').invoke(
      state,
      { variable: 'tMaxC', targetDay: 300, value: 10 },
      { seed: run.seed, catalog: run.catalog } as never,
    ) as {
      state: typeof state;
      code: string;
      data: { submission: { id: string } };
    };
    expect(result.code).toBe('OK');
    expect(result.data.submission.id).toBe('FC-0-1-401');
    const retained =
      result.state.extendedSystems?.infoNetwork?.forecastSubmissions ?? [];
    expect(retained).toHaveLength(400);
    expect(new Set(retained.map((entry) => entry.id)).size).toBe(400);
  });
});

describe('PFM-10 submit_forecast description matches its schema', () => {
  test('description names subjectId, which the closed schema admits', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'submit_forecast',
    );
    if (schema === undefined) throw new Error('missing submit_forecast schema');
    expect(schema.description).toContain('subjectId');
    expect(schema.description).not.toContain('subject_id');
    expect(schema.inputSchema['properties']).toHaveProperty('subjectId');
    const validation = validateToolArgs(tool('submit_forecast'), {
      variable: 'price',
      subjectId: 'corn',
      targetDay: 2,
      value: 500,
    });
    expect(validation.ok).toBe(true);
  });
});

describe('PFM-11 get_advice crop subject', () => {
  test('crop_id selects the subject and defaults to corn', async () => {
    const defaultRun = await createRun({ seed: 'v6-pfm11-default' });
    const defaultSession = createSession(defaultRun);
    const defaultRead = await invokeTool(defaultSession, 'get_advice', {
      sourceId: 'market_analyst',
      topic: 'price',
    });
    expect(defaultRead.code).toBe('OK');
    expect((defaultRead.data as { subjectId?: string }).subjectId).toBe('corn');

    const soybeanRun = await createRun({ seed: 'v6-pfm11-soybean' });
    const soybeanSession = createSession(soybeanRun);
    const soybean = await invokeTool(soybeanSession, 'get_advice', {
      sourceId: 'market_analyst',
      topic: 'price',
      crop_id: 'soybean',
    });
    expect(soybean.code).toBe('OK');
    expect((soybean.data as { subjectId?: string }).subjectId).toBe('soybean');
  });
});

describe('PFM-12 logistics dry_run surface', () => {
  test('logistics tools accept dry_run while observe does not', async () => {
    expect(toolAcceptsDryRun('schedule_delivery')).toBe(true);
    expect(toolAcceptsDryRun('haul_load')).toBe(true);
    expect(toolAcceptsDryRun('settle_elevator')).toBe(true);
    expect(toolAcceptsDryRun('get_market_prices')).toBe(false);
    const run = await createRun({ seed: 'v6-pfm12' });
    const preview = tool('settle_elevator').invoke(
      run.state,
      { lotId: 'NOPE', dry_run: true },
      { seed: run.seed, catalog: run.catalog } as never,
    ) as { data: { dryRun?: boolean } };
    expect(preview.data.dryRun).toBe(true);
  });
});

describe('PFM-13 bounded get_market_prices payload', () => {
  test('default omits closeHistory and days bounds it', async () => {
    const run = await createRun({ seed: 'v6-pfm13' });
    const closeHistory = Array.from({ length: 6 }, (_, index) => ({
      yearIndex: 0,
      day: index + 1,
      pricesCents: { corn: 500 },
    }));
    const state = {
      ...run.state,
      market: { ...(run.state.market ?? createMarketState()), closeHistory },
    };
    const context = { seed: run.seed, catalog: run.catalog } as never;
    const defaultRead = tool('get_market_prices').invoke(
      state,
      {},
      context,
    ) as {
      data: Record<string, unknown>;
    };
    expect(defaultRead.data).not.toHaveProperty('closeHistory');
    const bounded = tool('get_market_prices').invoke(
      state,
      { days: 5 },
      context,
    ) as { data: { closeHistory?: readonly unknown[] } };
    expect(bounded.data.closeHistory?.length).toBe(5);
  });
});

describe('PFM-14 marketing-plan revision history', () => {
  test('history exposes revisions and stays bounded at ten', async () => {
    const run = await createRun({ seed: 'v6-pfm14' });
    const session = createSession(run);
    for (let revision = 1; revision <= 11; revision += 1) {
      const recorded = await invokeTool(session, 'record_marketing_plan', {
        strategy: 'forward',
        crops: [
          {
            cropId: 'corn',
            plannedAcres: 100,
            plannedSalePct: 80,
            contractSharePct: 60,
            targetPriceCentsPerUnit: 500 + revision,
          },
        ],
      });
      expect(recorded.code).toBe('OK');
      if (revision === 2) {
        const early = await invokeTool(session, 'get_marketing_plan', {});
        const earlyHistory = (
          early.data as { history: readonly { revision: number }[] }
        ).history;
        expect(earlyHistory.map((entry) => entry.revision)).toEqual([1, 2]);
      }
    }
    const read = await invokeTool(session, 'get_marketing_plan', {});
    const history = (read.data as { history: readonly { revision: number }[] })
      .history;
    expect(history).toHaveLength(10);
    expect(history[0]?.revision).toBe(2);
    expect(history[9]?.revision).toBe(11);
  });
});

describe('PFM-02 forecast skill settlement seam', () => {
  async function stateWithForecast(
    submissions: readonly Record<string, unknown>[],
  ) {
    const run = await createRun({ seed: 'v6-pfm02' });
    const price = 500;
    const closes = {
      ...(run.state.market?.pricesCents ?? {}),
      corn: price,
    };
    return {
      ...run.state,
      clock: { ...run.state.clock, day: 3, phase: 'evening' as const },
      market: {
        ...(run.state.market ?? createMarketState()),
        pricesCents: closes,
        closeHistory: [{ yearIndex: 0, day: 2, pricesCents: closes }],
      },
      inventory: [
        ...run.state.inventory.filter((lot) => lot.id !== 'CF-PFM02-LOT'),
        {
          id: 'CF-PFM02-LOT',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          storageStructureId: 'elevator',
        },
      ],
      extendedSystems: {
        ...run.state.extendedSystems,
        infoNetwork: {
          ...(run.state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          forecastSubmissions: submissions,
        },
      },
      catalog: run.catalog,
      seed: run.seed,
    };
  }

  const forecast = (value: number) => ({
    id: 'FC-0-1-1',
    submittedAt: { yearIndex: 0, day: 1 },
    targetYearIndex: 0,
    targetDay: 2,
    variable: 'price',
    value,
    subjectId: 'corn',
  });

  test('accurate forecast raises sale price while inaccurate matches the engine quote', async () => {
    const run = await createRun({ seed: 'v6-pfm02' });
    const context = { seed: run.seed, catalog: run.catalog } as never;
    const args = { crop: 'corn', lotId: 'CF-PFM02-LOT', quantity: 100 };
    const accurate = await stateWithForecast([forecast(520)]);
    const inaccurate = await stateWithForecast([forecast(2000)]);
    const noForecast = await stateWithForecast([]);
    const accResult = tool('sell_spot').invoke(accurate, args, context) as {
      code: string;
      data: { netRevenueCents: number; forecastSkillBps?: number };
    };
    const inaccResult = tool('sell_spot').invoke(inaccurate, args, context) as {
      code: string;
      data: { netRevenueCents: number; forecastSkillBps?: number };
    };
    const noResult = tool('sell_spot').invoke(noForecast, args, context) as {
      code: string;
      data: { netRevenueCents: number; forecastSkillBps?: number };
    };
    expect(accResult.code).toBe('OK');
    expect(inaccResult.code).toBe('OK');
    expect(noResult.code).toBe('OK');
    expect(accResult.data.forecastSkillBps).toBeGreaterThan(0);
    expect(accResult.data.netRevenueCents).toBeGreaterThan(
      inaccResult.data.netRevenueCents,
    );
    expect(inaccResult.data.forecastSkillBps).toBeUndefined();
    expect(inaccResult.data.netRevenueCents).toBe(
      noResult.data.netRevenueCents,
    );
  });
});

describe('PFM-08 persona lane and runtime reprobe wiring', () => {
  test('the forecast lane runs real tools and reprobe covers calibration', () => {
    const lane = REAL_TOOL_PERSONA_LENSES.find(
      (candidate) => candidate.id === 'v6-price-forecast-timing-farmer',
    );
    if (lane === undefined) throw new Error('missing forecast persona lane');
    expect(lane.proxy).toBeUndefined();
    const names = lane.steps.map((step) => step.tool);
    expect(names).toContain('manage_markets');
    expect(names).toContain('submit_forecast');
    expect(names).toContain('sell_spot');
    expect(
      RUNTIME_REPROBE_SEAMS.some((seam) => seam.id === 'forecast.calibration'),
    ).toBe(true);
  });
});

describe('re-verified resolved findings PFM-01/03/07', () => {
  test('PFM-01 retention constant matches the 400-row invariant', async () => {
    const { FORECAST_SUBMISSION_LIMIT } = await import(
      '../../src/farmbench/engine/marketing-plan.ts'
    );
    expect(FORECAST_SUBMISSION_LIMIT).toBe(400);
  });

  test('PFM-03 duplicate sensor purchase is rejected after one install', async () => {
    const run = await createRun({ seed: 'v6-pfm03' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing starting field');
    const first = await invokeTool(session, 'buy_sensor', {
      sensorId: 'soil_moisture_probe',
      fieldId,
    });
    expect(first.code).toBe('OK');
    const duplicate = await invokeTool(session, 'buy_sensor', {
      sensorId: 'soil_moisture_probe',
      fieldId,
    });
    expect(duplicate.code).toBe('DUPLICATE_SENSOR');
  });

  test('PFM-07 observation projects forecast subjects', async () => {
    const run = await createRun({ seed: 'v6-pfm07' });
    const session = createSession(run);
    const submitted = await invokeTool(session, 'submit_forecast', {
      variable: 'price',
      subjectId: 'corn',
      targetDay: session.run.state.clock.day + 1,
      value: 500,
    });
    expect(submitted.code).toBe('OK');
    const observation = await invokeTool(session, 'get_observation', {});
    const data = observation.data as {
      v6?: { forecast?: { subjects?: readonly string[]; count?: number } };
    };
    expect(data.v6?.forecast?.subjects).toContain('corn');
    expect(data.v6?.forecast?.count).toBe(1);
  });
});
