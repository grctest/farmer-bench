import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadClimateCatalog } from '../../../src/farmbench/catalog/climate.ts';
import { loadEventsCatalog } from '../../../src/farmbench/catalog/events.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import {
  createAgronomySystem,
  quarterlyCropGdd,
} from '../../../src/farmbench/engine/agronomy.ts';
import { isWhiplashSequence } from '../../../src/farmbench/engine/calibrated-weather.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  convertFieldToEnergy,
  ENERGY_SETTLEMENT_DAYS,
  energyWeatherSeedForState,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  armDisasterCampaign,
  createEventSystem,
  DISASTER_CAMPAIGN_ARMING_COST_CENTS,
} from '../../../src/farmbench/engine/events.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { auctionHammerWithReserve } from '../../../src/farmbench/engine/machinery.ts';
import {
  createCropStand,
  gddForDay,
} from '../../../src/farmbench/engine/phenology.ts';
import { publishWeatherSeed } from '../../../src/farmbench/engine/run-config.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  advanceClimateState,
  climateRegimeForYear,
  climateRegimeSequence,
  createClimateSystem,
} from '../../../src/farmbench/engine/weather.ts';
import { enableWorkWindows } from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const climateCatalog = await loadClimateCatalog();
const eventsCatalog = await loadEventsCatalog();

function asRecord(value: unknown): Record<string, unknown> {
  return value as Record<string, unknown>;
}

function withSolarSite(state: FarmState): FarmState {
  const rich = {
    ...state,
    finance: { ...state.finance, cashCents: 100_000_000 },
  };
  const fieldId =
    rich.fields.find((field) => field.cropStand === undefined)?.id ??
    rich.fields[0]?.id ??
    'F-001';
  const converted = convertFieldToEnergy(rich, fieldId, 'solar', rich.clock, 1);
  if (!converted.ok) throw new Error(converted.code);
  return {
    ...converted.state,
    clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * 4),
  };
}

// @lat: [[weather#Weather and climate#Climate regimes]]
describe('A3 published run seed', () => {
  test('createRun publishes the seed used by metered settlement', async () => {
    for (const seed of ['1', '2']) {
      const run = await createRun({ seed });
      expect(run.state.runConfig?.weatherSeed).toBe(seed);
      expect(energyWeatherSeedForState(run.state)).toBe(seed);
    }
    const withConfig = await createRun({
      seed: 'a3-config',
      difficulty: 'hard',
      catalog,
    });
    expect(withConfig.state.runConfig?.weatherSeed).toBe('a3-config');
  });

  test('createSession and scripted-style selections keep the published seed', async () => {
    const run = await createRun({ seed: 'a3-session' });
    const session = createSession(run);
    expect(session.run.state.runConfig?.weatherSeed).toBe('a3-session');
    const selected = await createRun({
      seed: 'a3-selected',
      livestockDetail: 'cohort',
    });
    expect(selected.state.runConfig?.weatherSeed).toBe('a3-selected');
  });

  test('states without a published seed keep the deterministic hash fallback', async () => {
    const run = await createRun({ seed: 'a3-fallback' });
    const { weatherSeed: _unusedWeatherSeed, ...configWithoutWeatherSeed } =
      run.state.runConfig ?? {};
    const unpublished: FarmState = {
      ...run.state,
      runConfig: configWithoutWeatherSeed,
    };
    const fallback = energyWeatherSeedForState(unpublished);
    expect(fallback).toHaveLength(16);
    expect(energyWeatherSeedForState(unpublished)).toBe(fallback);
    expect(
      publishWeatherSeed(unpublished, 'a3-fallback').runConfig?.weatherSeed,
    ).toBe('a3-fallback');
  });

  test('meter revenue and auction quotes diverge across seeds 1 and 2', async () => {
    const revenues: number[] = [];
    const grosses: number[] = [];
    for (const seed of ['1', '2']) {
      const run = await createRun({ seed });
      const session = createSession({
        ...run,
        state: withSolarSite(run.state),
      });
      const settled = await invokeTool(session, 'settle_energy_contracts');
      expect(settled.code).toBe('OK');
      const revenueCents = asRecord(settled.data)['revenueCents'];
      expect(typeof revenueCents).toBe('number');
      revenues.push(revenueCents as number);
      const machine = run.state.machinery.machines[0];
      if (machine === undefined) throw new Error('no starting machine');
      const hammer = auctionHammerWithReserve({
        bookCents: 500_000,
        condition: machine.condition,
        engineHours: machine.engineHours ?? null,
        seed: energyWeatherSeedForState(run.state),
        yearIndex: 0,
        day: 120,
        machineId: machine.machineId,
        reservePriceCents: null,
      });
      grosses.push(hammer.grossCents);
    }
    expect(revenues[0]).not.toBe(revenues[1]);
    expect(grosses[0]).not.toBe(grosses[1]);
  });
});

// @lat: [[events-markets#Markets and risks#Events]]
describe('A3 realistic event rates', () => {
  test('no shipped event is dormant without an arming path', async () => {
    expect(eventsCatalog.events.length).toBeGreaterThan(0);
    for (const event of eventsCatalog.events) {
      expect(event.annual_probability).toBeGreaterThan(0);
    }
    const byId = new Map(
      eventsCatalog.events.map((event) => [event.id, event.annual_probability]),
    );
    for (const id of [
      'heat_dome',
      'derecho',
      'blizzard',
      'flood',
      'hail',
      'severe_drought',
      'wildfire_smoke',
      'power_outage',
      'storm',
      'wind',
    ]) {
      expect(byId.get(id) ?? 0).toBeGreaterThan(0);
    }
    expect(byId.get('derecho')).toBeCloseTo(0.057, 6);
    expect(byId.get('blizzard')).toBeCloseTo(0.25, 6);
    expect(byId.get('severe_drought')).toBeCloseTo(0.1, 6);
    expect(byId.get('wildfire_smoke')).toBeCloseTo(0.12, 6);
  });

  test('an armed wildfire-smoke event closes the cached work window', () => {
    const smokeOnly: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'wildfire_smoke',
          name: 'Wildfire smoke intrusion',
          trigger: 'weather',
          annual_probability: 1,
          duration_ticks: 6,
          severity: 'medium',
          affected_systems: ['weather'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const state = enableWorkWindows(buildStartingState(catalog), 'a3-smoke');
    const clock = {
      ...state.clock,
      day: 100,
      phase: 'night' as const,
      ticks: 400,
    };
    const system = createEventSystem(smokeOnly);
    const next = system.run(
      { ...state, clock },
      { completedClock: clock, seed: 'a3-smoke' },
    );
    expect(
      next.events.some((event) => event.eventId === 'wildfire_smoke'),
    ).toBe(true);
    expect(
      next.extendedSystems?.workWindow?.today.smokeIndex,
    ).toBeGreaterThanOrEqual(80);
  });
});

describe('A3 catalog regime drawability', () => {
  test('every catalog probability band and effective kind is reachable', () => {
    const effectiveKinds = new Set<string>();
    const drawnBands = new Set<string>();
    for (let index = 0; index < 256; index += 1) {
      const seed = `a3-regime-${index}`;
      for (let yearIndex = 0; yearIndex < 4; yearIndex += 1) {
        effectiveKinds.add(
          climateRegimeForYear(seed, yearIndex, climateCatalog),
        );
        const draw = uniform(seed, 'weather', yearIndex, 'climate-regime', 0);
        let cumulative = 0;
        for (const regime of climateCatalog.regimes) {
          cumulative += Math.max(0, Math.min(1, regime.annual_probability));
          if (draw < cumulative) {
            drawnBands.add(regime.kind);
            break;
          }
        }
      }
    }
    for (const regime of climateCatalog.regimes) {
      expect(regime.annual_probability).toBeGreaterThan(0);
      expect(drawnBands.has(regime.kind)).toBe(true);
    }
    for (const kind of ['neutral', 'drought', 'wet', 'heat', 'cool']) {
      expect(effectiveKinds.has(kind)).toBe(true);
    }
    const cool = climateCatalog.regimes.find(
      (regime) => regime.kind === 'cool',
    );
    expect(cool?.annual_probability).toBeCloseTo(0.06, 6);
  });

  test('cool regimes persist without breaking whiplash suppression', () => {
    let coolFound = false;
    for (let index = 0; index < 128; index += 1) {
      const seed = `a3-cool-${index}`;
      const state = advanceClimateState(
        undefined,
        { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
        seed,
        climateCatalog,
      );
      if (state?.regime?.kind === 'cool') coolFound = true;
      const sequence = climateRegimeSequence(seed, 6, climateCatalog);
      expect(
        isWhiplashSequence(
          sequence.map((regime) =>
            regime === 'drought' ? 'dry' : regime === 'wet' ? 'wet' : 'normal',
          ),
        ),
      ).toBe(false);
    }
    expect(coolFound).toBe(true);
  });
});

describe('A3 costed campaign arming and regime-aware GDD', () => {
  test('disaster campaigns arm through run config or a costed public call', async () => {
    const base = await createRun({ seed: 'a3-campaign' });
    const armed = armDisasterCampaign(base.state, 'wind_derecho_chain', 42);
    expect(armed.ok).toBe(true);
    if (!armed.ok) return;
    expect(armed.costCents).toBe(DISASTER_CAMPAIGN_ARMING_COST_CENTS);
    expect(armed.state.finance.cashCents).toBe(
      base.state.finance.cashCents - DISASTER_CAMPAIGN_ARMING_COST_CENTS,
    );
    expect(armed.state.runConfig?.activeDisasterCampaign).toEqual({
      campaignId: 'wind_derecho_chain',
      startDay: 42,
    });
    expect(armDisasterCampaign(armed.state, 'wind_derecho_chain', 42).ok).toBe(
      false,
    );
    expect(armDisasterCampaign(base.state, 'missing_campaign', 42).ok).toBe(
      false,
    );
    expect(armDisasterCampaign(base.state, 'wind_derecho_chain', 0).ok).toBe(
      false,
    );
    const selected = await createRun({
      seed: 'a3-campaign-selected',
      disasterCampaign: { campaignId: 'hail_replant_squeeze', startDay: 30 },
    });
    expect(selected.state.runConfig?.activeDisasterCampaign).toEqual({
      campaignId: 'hail_replant_squeeze',
      startDay: 30,
    });
    expect(selected.state.finance.cashCents).toBe(
      base.state.finance.cashCents - DISASTER_CAMPAIGN_ARMING_COST_CENTS,
    );
  });

  test('growing-season shift changes crop thermal time', () => {
    expect(gddForDay(10, 15, 25)).toBeCloseTo(10, 6);
    expect(gddForDay(10, 15, 25, Number.POSITIVE_INFINITY, 10)).toBeCloseTo(
      11,
      6,
    );
    expect(gddForDay(10, 15, 25, Number.POSITIVE_INFINITY, -5)).toBeCloseTo(
      9.5,
      6,
    );
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: 1200,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    expect(quarterlyCropGdd(stand, 15, 25, 120, 15, 10)).toBeGreaterThan(
      quarterlyCropGdd(stand, 15, 25, 120, 15, 0),
    );
  });

  test('the climate system is the single catalog-aware regime authority', async () => {
    const run = await createRun({ seed: 'a3-authority' });
    const clock = clockAtTick(1_460 + 3);
    const state = { ...run.state, clock };
    const without = runTick(state, [createAgronomySystem(10)], {
      seed: run.seed,
    }, undefined, { allowPartialSystems: true });
    expect(without.climate).toBe(state.climate);
    const withAuthority = runTick(
      state,
      [createClimateSystem(climateCatalog), createAgronomySystem(10)],
      { seed: run.seed },
    undefined, { allowPartialSystems: true });
    expect(withAuthority.climate?.regime).toBeDefined();
  });
});

expectTypeOf(publishWeatherSeed).not.toBeAny();
expectTypeOf(armDisasterCampaign).not.toBeAny();
expectTypeOf(climateRegimeSequence).not.toBeAny();
