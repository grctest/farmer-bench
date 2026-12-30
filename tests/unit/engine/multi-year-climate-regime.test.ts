/** Regression tests for the multi-year climate regime readiness report. */
// @lat: [[weather#Weather and climate#Climate regimes]]
import { describe, expect, test } from 'bun:test';
import { parseClimateCatalog } from '../../../src/farmbench/catalog/climate.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceClimateState,
  applyClimateRegimeState,
  climateRegimeForYear,
  climateRegimeSequence,
  dailyWeather,
  REGIME_ET0_MULTIPLIER,
  weatherYear,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import multiYearBaseline from '../../../docs/reference/climate-regime-multi-year-baseline.json' with {
  type: 'json',
};

const catalog = await loadCatalogBundle();

function regimeRecord(
  kind: 'neutral' | 'drought' | 'wet' | 'heat' | 'cool',
  id: string,
) {
  return {
    id,
    regimeId: `climate-${kind}`,
    kind,
    startedYearIndex: 0,
    startedDay: 1,
    endsYearIndex: 0,
    endsDay: 365,
    severity: 1,
  } as NonNullable<FarmState['climate']>['regime'];
}

describe('multi-year climate regime readiness', () => {
  test('day-1 run creation seeds the catalog-backed regime before any tick', async () => {
    const run = await createRun({ seed: 'seed-2' });
    const session = createSession(run);
    const expectedKind = climateRegimeForYear('seed-2', 0, catalog.climate);
    const climate = await invokeTool(session, 'get_climate', {});
    expect(climate.code).toBe('OK');
    const data = climate.data as {
      regime: { kind: string; regimeId: string } | null;
      outlook?: { expectedRemainingYears?: number };
      planning?: { waterDemand?: string };
      effectiveShifts?: { et0Multiplier?: number };
    };
    expect(data.regime?.kind).toBe(expectedKind);
    expect(data.regime?.regimeId).toBe(
      catalog.climate?.regimes.find((regime) => regime.kind === expectedKind)
        ?.id,
    );
    expect(data.outlook?.expectedRemainingYears).toBeGreaterThan(0);
    expect(data.planning?.waterDemand).toBeDefined();
    expect(typeof data.effectiveShifts?.et0Multiplier).toBe('number');

    const observation = await invokeTool(session, 'get_observation', {});
    const obsClimate = (
      observation.data as {
        climate?: {
          regime?: { kind: string; effectiveShifts?: unknown };
          enablingTool?: string;
        };
        weatherView?: {
          forecastBand?: { regime?: string; enablingTool?: string };
        };
      }
    ).climate;
    expect(obsClimate?.regime?.kind).toBe(expectedKind);
    expect(obsClimate?.enablingTool).toBe('get_climate');
    expect(obsClimate?.regime?.effectiveShifts).toBeDefined();
  });

  test('neutral seed reads neutral on day 1 (no false drought)', async () => {
    const run = await createRun({ seed: 'seed-1' });
    const session = createSession(run);
    const climate = await invokeTool(session, 'get_climate', {});
    const data = climate.data as { regime: { kind: string } };
    expect(data.regime.kind).toBe('neutral');
  });

  test('persisted regimes shift ET0: drought/heat > neutral > wet/cool', () => {
    const weather = dailyWeather('et0-seed', 200);
    const et0For = (kind: 'neutral' | 'drought' | 'wet' | 'heat' | 'cool') =>
      applyClimateRegimeState(
        weather,
        { severity: 1, et0Multiplier: REGIME_ET0_MULTIPLIER[kind] },
        'et0-seed',
      ).et0Mm;
    const neutral = et0For('neutral');
    expect(et0For('drought')).toBeGreaterThan(neutral);
    expect(et0For('heat')).toBeGreaterThan(neutral);
    expect(et0For('wet')).toBeLessThan(neutral);
    expect(et0For('cool')).toBeLessThan(neutral);
  });

  test('regime-aware year sweep differs from the regime-blind baseline', () => {
    const baseline = weatherYear('year-sweep');
    const climate = advanceClimateState(
      undefined,
      { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      'seed-2',
      catalog.climate,
    );
    const regimeAware = weatherYear('seed-2', climate, catalog.climate);
    expect(regimeAware.length).toBe(365);
    const baselineRain = baseline.reduce((sum, day) => sum + day.precipMm, 0);
    const regimeRain = regimeAware.reduce((sum, day) => sum + day.precipMm, 0);
    expect(regimeRain).not.toBeCloseTo(baselineRain, 3);
  });

  test('catalog probabilities sum to 1 and invalid sums throw', () => {
    const sum = (catalog.climate?.regimes ?? []).reduce(
      (total, regime) => total + regime.annual_probability,
      0,
    );
    expect(sum).toBeCloseTo(1, 9);
    const invalid = {
      schema_version: 1,
      regimes: (catalog.climate?.regimes ?? []).map((regime, index) =>
        index === 0 ? { ...regime, annual_probability: 0.4 } : regime,
      ),
    };
    expect(() => parseClimateCatalog(invalid)).toThrow(/sum to 1/);
  });

  test('whiplash suppression uses the catalog neutral id and duration band', () => {
    let seed: string | undefined;
    for (let index = 0; index < 256 && seed === undefined; index += 1) {
      const candidate = `multi-year-whiplash-${index}`;
      if (climateRegimeForYear(candidate, 3, catalog.climate) === 'wet') {
        seed = candidate;
      }
    }
    expect(seed).toBeDefined();
    if (seed === undefined) return;
    const next = advanceClimateState(
      {
        regime: regimeRecord('drought', 'CLIMATE-DRY'),
        history: [regimeRecord('wet', 'CLIMATE-WET')],
      },
      { yearIndex: 3, day: 1, phase: 'morning', ticks: 3 * 1460 },
      seed,
      catalog.climate,
    );
    const neutralId = catalog.climate?.regimes.find(
      (regime) => regime.kind === 'neutral',
    )?.id;
    expect(next?.regime.kind).toBe('neutral');
    expect(next?.regime.regimeId).toBe(neutralId);
    const neutralBand = catalog.climate?.regimes.find(
      (regime) => regime.kind === 'neutral',
    );
    const duration =
      (next?.regime.endsYearIndex ?? 0) -
      (next?.regime.startedYearIndex ?? 0) +
      1;
    expect(duration).toBeGreaterThanOrEqual(neutralBand?.min_years ?? 1);
    expect(duration).toBeLessThanOrEqual(neutralBand?.max_years ?? 30);
  });

  test('multi-year rollover persists duration across years and records history', () => {
    const clock = { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 };
    const first = advanceClimateState(
      undefined,
      clock,
      'seed-2',
      catalog.climate,
    );
    expect(first?.regime.kind).toBe('drought');
    expect(first?.regime.endsYearIndex).toBeGreaterThanOrEqual(1);
    const sameYear = advanceClimateState(
      first,
      { ...clock, yearIndex: 1, day: 1, ticks: 1460 },
      'seed-2',
      catalog.climate,
    );
    if (
      first?.regime.endsYearIndex !== undefined &&
      first.regime.endsYearIndex >= 1
    ) {
      expect(sameYear).toBe(first);
    }
    const expiredClock = {
      yearIndex: (first?.regime.endsYearIndex ?? 0) + 1,
      day: 1,
      phase: 'morning' as const,
      ticks: 0,
    };
    const rolled = advanceClimateState(
      first,
      expiredClock,
      'seed-2',
      catalog.climate,
    );
    expect(rolled?.history?.map((record) => record.kind)).toContain('drought');
    expect(rolled?.regime.id).not.toBe(first?.regime.id);
  });

  test('the committed multi-year baseline matches the persisted regime timeline', () => {
    for (const seed of ['1', '2', '3']) {
      let climate = advanceClimateState(
        undefined,
        { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
        seed,
        catalog.climate,
      );
      const expected = multiYearBaseline.timelines[
        seed as keyof typeof multiYearBaseline.timelines
      ];
      for (let yearIndex = 0; yearIndex < 6; yearIndex += 1) {
        if (yearIndex > 0) {
          climate = advanceClimateState(
            climate,
            {
              yearIndex,
              day: 1,
              phase: 'morning',
              ticks: yearIndex * 1460,
            },
            seed,
            catalog.climate,
          );
        }
        expect(climate?.regime.kind).toBe(expected[yearIndex]?.kind);
        expect(climate?.regime.regimeId).toBe(
          expected[yearIndex]?.regimeId,
        );
        expect(climate?.regime.endsYearIndex).toBe(
          expected[yearIndex]?.endsYearIndex,
        );
      }
    }
  });

  test('climateRegimeSequence matches the persisted advanceClimateState sequence', () => {
    const sequence = climateRegimeSequence('seed-2', 8, catalog.climate);
    let climate = advanceClimateState(
      undefined,
      { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
      'seed-2',
      catalog.climate,
    );
    const persisted: string[] = [];
    for (let yearIndex = 0; yearIndex < 8; yearIndex += 1) {
      if (yearIndex > 0) {
        climate = advanceClimateState(
          climate,
          { yearIndex, day: 1, phase: 'morning', ticks: yearIndex * 1460 },
          'seed-2',
          catalog.climate,
        );
      }
      persisted.push(climate?.regime.kind ?? 'missing');
    }
    expect(sequence).toEqual(persisted);
  });

  test('the lens counterfactual varies the climate regime, not a generic yield patch', () => {
    const state = buildStartingState(catalog);
    const spec = lensCounterfactualSpec('multi-year-climate-regime-farmer');
    const careful = spec.transform(state, 'careful');
    const control = spec.transform(state, 'control');
    expect(careful.climate?.regime.kind).toBe('neutral');
    expect(control.climate?.regime.kind).toBe('drought');
    expect(careful.climate?.regime.regimeId).toBe('climate-normal');
    expect(control.climate?.regime.regimeId).toBe('climate-drought');
    expect(
      careful.fields[0]?.cropStand?.biologicalYieldPerAcre ?? 0,
    ).toBeGreaterThan(
      control.fields[0]?.cropStand?.biologicalYieldPerAcre ?? 0,
    );
    expect(computeNav(careful).total).toBeGreaterThan(
      computeNav(control).total,
    );
  });

  test('get_climate advertises only honored arguments', () => {
    const tool = findTool('get_climate');
    if (tool === undefined) throw new Error('missing get_climate');
    const properties = tool.inputSchema?.['properties'];
    const keys =
      typeof properties === 'object' && properties !== null
        ? Object.keys(properties).sort()
        : [];
    expect(keys).toEqual(['includeDefinition', 'includeHistory']);
    const state = buildStartingState(catalog);
    const result = tool.invoke(
      state,
      { includeHistory: false, includeDefinition: false },
      {
        seed: '1',
        catalog,
      } as never,
    );
    const data = result.data as { history: unknown[]; definition: unknown };
    expect(data.history).toEqual([]);
    expect(data.definition).toBeNull();
  });
});
