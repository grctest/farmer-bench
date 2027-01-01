/** Storm tile blowout readiness: storm gate, repair order, risk parity, install bounds, decay, sediment. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { nightlyBlowoutRisk } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  DEFAULT_TILE_SYSTEM,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  repairTileBlowout,
  STORM_WIND_MS,
  stormTileBlowoutProbability,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry;
}

function tiledDrainage(
  acres: number,
  overrides: Partial<FieldDrainage> = {},
): FieldDrainage {
  return {
    acres,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0.1,
    waterwayFraction: 0.08,
    tileCondition: 1,
    waterwayCondition: 1,
    installYearIndex: 0,
    ...overrides,
  };
}

function firstBlowoutNight(
  seed: string,
  field: FarmState['fields'][number],
  climate: FarmState['climate'],
) {
  for (let day = 1; day <= 365; day += 1) {
    const local = weatherForField({
      seed,
      ...(climate === undefined ? {} : { climate }),
      yearIndex: 0,
      day,
      fieldId: field.id,
      profile: fieldWeatherProfileForField(field),
      regional: weatherForRunDay({
        seed,
        ...(climate === undefined ? {} : { climate }),
        yearIndex: 0,
        day,
      }),
    });
    const probability = stormTileBlowoutProbability({
      rainMm: local.precipMm,
      windMs: local.windMs,
      slopePct: 1,
      tileCondition: 0.1,
      outletBlocked: true,
    });
    const roll = uniform(seed, 'weather', day, `tile-blowout:${field.id}`, 0);
    if (probability > 0 && roll < probability) {
      return { day, probability, roll };
    }
  }
  return null;
}

describe('storm-tile-blowout readiness', () => {
  test('storm gate is reachable by the generator wind tail and a documented seed fires', async () => {
    expect(
      stormTileBlowoutProbability({
        rainMm: 0,
        windMs: STORM_WIND_MS,
        slopePct: 3,
        tileCondition: 1,
      }),
    ).toBeGreaterThan(0);

    let storms = 0;
    let hits = 0;
    for (const seed of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']) {
      const run = await createRun({ seed });
      const field = run.state.fields[0];
      if (field === undefined) continue;
      const profile = fieldWeatherProfileForField(field);
      for (let day = 1; day <= 365; day += 1) {
        const regional = weatherForRunDay({
          seed,
          climate: run.state.climate,
          yearIndex: 0,
          day,
        });
        const local = weatherForField({
          seed,
          climate: run.state.climate,
          yearIndex: 0,
          day,
          fieldId: field.id,
          profile,
          regional,
        });
        const p = stormTileBlowoutProbability({
          rainMm: local.precipMm,
          windMs: local.windMs,
          slopePct: 3,
          tileCondition: 1,
        });
        if (p > 0) storms += 1;
        const roll = uniform(
          seed,
          'weather',
          day,
          `tile-blowout:${field.id}`,
          0,
        );
        if (p > 0 && roll < p) hits += 1;
      }
    }
    expect(storms).toBeGreaterThan(0);
    expect(hits).toBeGreaterThan(0);
  });

  test('a blowout persists, queues a repair_tile order, and repair restores 90% capacity', async () => {
    const run = await createRun({ seed: 'c2-tile' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seed = 'tile-0';
    const hit = firstBlowoutNight(seed, field, run.state.climate);
    if (hit === null) throw new Error('seed has no blowout night');
    const state = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: hit.day,
        phase: 'night' as const,
        ticks: (hit.day - 1) * PHASES_PER_DAY + 3,
      },
      fields: [
        {
          ...field,
          drainage: tiledDrainage(field.acres, {
            tileCondition: 0.1,
            outletBlocked: true,
            wetSpotFraction: 0.1,
            waterwayFraction: 0.05,
          }),
        },
      ],
    };
    const blown = runTick(
      state,
      [createAgronomySystem(10)],
      { seed },
      undefined,
      { allowPartialSystems: true },
    );
    const blownField = blown.fields[0];
    expect(blownField?.drainage?.tileBlowout).toBe(true);
    expect(
      blownField?.drainage?.tileBlowoutDetail?.repairCostCents,
    ).toBeGreaterThan(0);
    const repair = blown.workOrders.find(
      (order) => order.effectData?.kind === 'repair_tile',
    );
    expect(repair).toBeDefined();
    expect(repair?.operation).toBe('repair_tile');
    expect(blown.notices.some((notice) => notice.code === 'TILE_BLOWOUT')).toBe(
      true,
    );

    const repaired = repairTileBlowout(blownField!.drainage!);
    expect(repaired.tileCondition).toBe(0.9);
    expect(effectiveDrainageCoefficientMmPerDay(repaired)).toBeCloseTo(10.8, 5);
  });

  test('risk reads agree with the nightly roll, cooldown and blown state', async () => {
    const run = await createRun({ seed: 'ready-risk' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const drainage = tiledDrainage(field.acres);
    const stormDay = (() => {
      for (let day = 1; day <= 365; day += 1) {
        const regional = weatherForRunDay({
          seed: 'ready-risk',
          climate: run.state.climate,
          yearIndex: 0,
          day,
        });
        if (
          stormTileBlowoutProbability({
            rainMm: regional.precipMm,
            windMs: regional.windMs,
            slopePct: 3,
            tileCondition: 1,
          }) > 0
        ) {
          return day;
        }
      }
      return 1;
    })();

    const make = (d: FieldDrainage) => ({
      ...run.state,
      clock: { ...run.state.clock, day: stormDay, phase: 'night' as const },
      fields: [{ ...field, drainage: d }],
    });

    const healthy = make(drainage);
    const expected = nightlyBlowoutRisk({
      state: healthy,
      field: healthy.fields[0]!,
      seed: 'ready-risk',
      yearIndex: 0,
      day: stormDay,
    });
    const status = tool('get_drainage_status').invoke(
      healthy,
      { fieldId: field.id },
      { seed: 'ready-risk' },
    );
    const rows = (status.data as { fields: Array<Record<string, unknown>> })
      .fields;
    expect(rows[0]?.['blowoutProbability']).toBeCloseTo(expected, 12);
    const risk = tool('get_drainage_risk').invoke(
      healthy,
      { fieldId: field.id },
      { seed: 'ready-risk' },
    );
    expect(
      (risk.data as Record<string, unknown>)['blowoutProbability'],
    ).toBeCloseTo(Math.round(expected * 1000) / 1000, 12);

    const blownState = make({ ...drainage, tileBlowout: true });
    const blownStatus = tool('get_drainage_status').invoke(
      blownState,
      { fieldId: field.id },
      { seed: 'ready-risk' },
    );
    const blownRows = (
      blownStatus.data as { fields: Array<Record<string, unknown>> }
    ).fields;
    expect(blownRows[0]?.['blowoutProbability']).toBe(0);
    const blownRisk = tool('get_drainage_risk').invoke(
      blownState,
      { fieldId: field.id },
      { seed: 'ready-risk' },
    );
    expect(
      (blownRisk.data as Record<string, unknown>)['blowoutProbability'],
    ).toBe(0);

    const cooled = make({ ...drainage, lastBlowoutYearIndex: 0 });
    const cooledStatus = tool('get_drainage_status').invoke(
      cooled,
      { fieldId: field.id },
      { seed: 'ready-risk' },
    );
    expect(
      (cooledStatus.data as { fields: Array<Record<string, unknown>> })
        .fields[0]?.['blowoutProbability'],
    ).toBe(0);
  });

  test('get_drainage_status publishes blowout detail and enabling args', async () => {
    const run = await createRun({ seed: 'ready-detail' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const fieldId = field.id;
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 211, phase: 'morning' as const },
      fields: [
        {
          ...field,
          drainage: tiledDrainage(field.acres, {
            tileBlowout: true,
            tileCondition: 0.6,
            tileBlowoutDetail: {
              cause: 'storm',
              drainageCoefficientBeforeMmPerDay: 12,
              drainageCoefficientAfterMmPerDay: 1.1,
              wetSpotFraction: 0.12,
              repairCostCents: 304_000,
              yearIndex: 0,
              day: 211,
            },
          }),
        },
      ],
    };
    const result = tool('get_drainage_status').invoke(
      state,
      { fieldId },
      { seed: 'ready-detail' },
    );
    const row = (result.data as { fields: Array<Record<string, unknown>> })
      .fields[0];
    expect(row?.['tileBlowoutDetail']).toMatchObject({
      cause: 'storm',
      repairCostCents: 304_000,
    });
    expect(row?.['enablingArgs']).toEqual({ fieldId });
    expect(row?.['enablingTool']).toBe('repair_tile');
  });

  test('install_tile rejects over-max geometry and pre-worn condition overrides', async () => {
    const run = await createRun({ seed: 'ready-install' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const enoughCash = 100_000_000;
    const state = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: enoughCash },
    };
    const wide = tool('install_tile').invoke(
      state,
      { fieldId: field.id, waterwayFraction: 0.9 },
      { catalog, seed: 'ready-install' },
    );
    expect(wide.code).toBe('VALIDATION_ERROR');
    const worn = tool('install_tile').invoke(
      state,
      { fieldId: field.id, tileCondition: 0.4 },
      { catalog, seed: 'ready-install' },
    );
    expect(worn.code).toBe('VALIDATION_ERROR');
    const ok = tool('install_tile').invoke(
      state,
      { fieldId: field.id, waterwayFraction: 0.2 },
      { catalog, seed: 'ready-install' },
    );
    expect(ok.code).toBe('OK');
    const installed = ok.state.fields.find((f) => f.id === field.id);
    expect(installed?.drainage?.waterwayFraction).toBe(0.2);
    expect(installed?.drainage?.tileCondition).toBe(1);
  });

  test('day-1 upkeep no longer cancels annual tile-condition decay', async () => {
    const run = await createRun({ seed: 'ready-decay' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clock = {
      ...run.state.clock,
      day: 1,
      yearIndex: 0,
      phase: 'night' as const,
      ticks: 3,
    };
    const state = {
      ...run.state,
      clock,
      fields: [{ ...field, drainage: tiledDrainage(field.acres) }],
    };
    const next = runNightAutomations(state, clock, 'ready-decay').state;
    expect(next.fields[0]?.drainage?.tileCondition ?? 1).toBeLessThan(1);
  });

  test('waterway sediment settles without tile and publishes lastNightlySoilLoss', async () => {
    const run = await createRun({ seed: 'ready-sediment' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let rainDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      const regional = weatherForRunDay({
        seed: 'ready-sediment',
        climate: run.state.climate,
        yearIndex: 0,
        day,
      });
      if (regional.precipMm > 20) {
        rainDay = day;
        break;
      }
    }
    const state = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: rainDay,
        phase: 'night' as const,
        ticks: (rainDay - 1) * PHASES_PER_DAY + 3,
      },
    };
    const ticked = runTick(
      state,
      [createAgronomySystem(10)],
      {
        seed: 'ready-sediment',
      },
      undefined,
      { allowPartialSystems: true },
    );
    const settled = ticked.fields[0];
    expect(settled?.lastNightlySoilLoss).toBeDefined();
    expect(
      settled?.lastNightlySoilLoss?.waterwaySedimentKgHa ?? 0,
    ).toBeGreaterThan(0);
    expect(settled?.lastNightlySoilLoss?.totalKgHa ?? 0).toBeGreaterThan(
      settled?.lastNightlySoilLoss?.erosionKgHa ?? 0,
    );
  });
});
