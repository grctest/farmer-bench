/** Acceptance tests for regime-aligned weather, annual settlement horizon and site readouts. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  convertFieldToEnergy,
  ENERGY_CONTRACTED_FLOOR_SHARE,
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_SETTLEMENT_DAYS,
  energyWeatherSeedForState,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  weatherForRunDay,
} from '../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Opens a funded state with a solar site on a crop-free field. */
function withSolarSite(day = 100): FarmState {
  const base = buildStartingState(catalog);
  const rich: FarmState = {
    ...base,
    clock: clockAtTick((day - 1) * PHASES_PER_DAY),
    finance: { ...base.finance, cashCents: 500_000_000 },
    runConfig: { ...base.runConfig, weatherSeed: 'energy-weather-seed' },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
  };
  const converted = convertFieldToEnergy(
    rich,
    rich.fields[0]?.id ?? 'F-001',
    'solar',
    rich.clock,
    1,
  );
  if (!converted.ok) throw new TypeError('conversion failed');
  return converted.state;
}

/** Adds a wet climate regime to a state. */
function withWetRegime(state: FarmState): FarmState {
  return {
    ...state,
    climate: {
      ...state.climate,
      regime: {
        id: 'R-WET',
        regimeId: 'wet',
        kind: 'wet',
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 2,
        endsDay: 365,
        severity: 1,
      },
    },
  };
}

/** Tool results with loosely typed data for boundary assertions. */
interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

/** Wraps invokeTool so result data can be indexed by key. */
async function toolCall(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  const result = await invokeTool(session as never, name, args as never);
  return result as unknown as LooseToolResult;
}

// @lat: [[tests/unit#Automation and energy readiness fixes#Energy weather and annual settlement readouts]]
describe('energy fixes: weather regime and annual horizon', () => {
  test('F-07 status publishes the regime-adjusted weather used by settlement', async () => {
    const state = withWetRegime(withSolarSite(120));
    const seed = energyWeatherSeedForState(state);
    const expected = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(expected.solarMj).not.toBe(
      dailyWeather(seed, state.clock.day).solarMj,
    );
    const run = await createRun({ seed: 'energy-weather-status' });
    const session = createSession({ ...run, state });
    const status = await toolCall(session, 'get_enterprise_status', {});
    expect(status.code).toBe('OK');
    const weather = status.data?.['energyWeather'] as
      | { readonly solarMjToday?: number; readonly source?: string }
      | undefined;
    expect(weather?.source).toBe('weatherForRunDay');
    expect(weather?.solarMjToday).toBe(expected.solarMj);
  });

  test('F-06/F-07 settlement uses a full annual weather horizon', async () => {
    const early = withWetRegime(withSolarSite(100));
    const late = {
      ...early,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
    };
    const run = await createRun({ seed: 'energy-horizon' });
    const earlySession = createSession({ ...run, state: early });
    const lateSession = createSession({ ...run, state: late });
    const first = await toolCall(earlySession, 'settle_energy_contracts', {});
    const second = await toolCall(lateSession, 'settle_energy_contracts', {});
    // Settlement is day-gated to the annual horizon: an early call prices
    // nothing rather than a partial season.
    expect(first.code).toBe('NOT_DUE');
    expect(first.data?.['settlementDueDay']).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(second.code).toBe('OK');
    expect(first.data?.['solarMjSeasonTotal']).toBeUndefined();
    expect(second.data?.['solarMjSeasonTotal']).toBeGreaterThan(0);
    expect(first.data?.['revenueCents']).toBeUndefined();
    expect(second.data?.['revenueCents']).toBeGreaterThan(0);
  });

  test('F-09 site status publishes condition, shares and the settlement due day', async () => {
    const state = withSolarSite(100);
    const run = await createRun({ seed: 'energy-site-status' });
    const session = createSession({ ...run, state });
    const status = await toolCall(session, 'get_enterprise_status', {});
    const sites = status.data?.['energySiteStatus'] as
      | readonly Record<string, unknown>[]
      | undefined;
    expect(sites).toHaveLength(1);
    expect(sites?.[0]?.['condition']).toBe(100);
    expect(sites?.[0]?.['contractedFloorShare']).toBe(
      ENERGY_CONTRACTED_FLOOR_SHARE,
    );
    expect(sites?.[0]?.['gridExportShare']).toBe(ENERGY_GRID_EXPORT_SHARE);
    expect(sites?.[0]?.['settlementDueDay']).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(sites?.[0]?.['enablingTool']).toBe('settle_energy_contracts');
  });
});
