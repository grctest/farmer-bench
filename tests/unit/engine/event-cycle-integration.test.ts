/** Isolated coverage for event, cycle, compliance and starting-state hooks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { majorFloodDurationTicks } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  INSPECTION_FINE_CENTS,
  recordSprayStopBreachViolations,
} from '../../../src/farmbench/engine/compliance.ts';
import {
  createEventSystem,
  eventSeverityMagnitude,
  floodLiveBandForState,
  isEventActive,
} from '../../../src/farmbench/engine/events.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { saturationWaterMm } from '../../../src/farmbench/engine/soil.ts';
import type {
  EventState,
  NoticeState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  COMPOUND_DISASTER_CAMPAIGNS,
  type CompoundDisasterKind,
  compoundDisasterSchedule,
} from '../../../src/farmbench/engine/weather.ts';
import {
  environmentalEventDriverState,
  LIFECYCLE_DRIVERS,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { SCENARIOS } from '../../../src/farmbench/runner/scenario-library.ts';

// @lat: [[unit-engine#Engine unit tests#event-cycle-integration]]
const catalog = await loadCatalogBundle();

describe('event and cycle integration', () => {
  test('event activity still resolves by tick', () => {
    const events: readonly EventState[] = [
      {
        id: 'EV-1',
        eventId: 'hail',
        name: 'Hail',
        yearIndex: 0,
        day: 10,
        phase: 'night',
        startTick: 10,
        expiresAtTick: 20,
        severity: 'high',
        affectedSystems: ['agronomy'],
      },
    ];
    expect(isEventActive(events, 'hail', 15)).toBe(true);
    expect(isEventActive(events, 'hail', 25)).toBe(false);
  });

  test('compound campaigns ship hail, wind and replant shocks', () => {
    for (const id of ['hail_replant_squeeze', 'wind_derecho_chain']) {
      expect(COMPOUND_DISASTER_CAMPAIGNS[id]).toBeDefined();
      const schedule = compoundDisasterSchedule(id, 90);
      expect(schedule.length).toBeGreaterThanOrEqual(3);
      expect(schedule.some((step) => step.kind === 'replant_squeeze')).toBe(
        true,
      );
    }
    const kinds = Object.values(COMPOUND_DISASTER_CAMPAIGNS).flatMap(
      (campaign) => campaign.steps.map((step) => step.kind),
    );
    const requiredKinds: readonly CompoundDisasterKind[] = [
      'hail',
      'wind',
      'replant_squeeze',
    ];
    for (const kind of requiredKinds) {
      expect(kinds).toContain(kind);
    }
  });

  test('hazard magnitude is bounded including compound amplification', () => {
    expect(eventSeverityMagnitude({ severity: 'low' })).toBeCloseTo(0.4);
    expect(
      eventSeverityMagnitude({ severity: 'high', compoundFactor: 2 }),
    ).toBe(2);
  });

  test('spray-stop breaches are priced and deduped per field and day', () => {
    expect(INSPECTION_FINE_CENTS['spray_stop_breach']).toBeGreaterThan(0);
    const base = buildStartingState(catalog);
    const notice: NoticeState = {
      id: 'NOTICE-SPRAY-STOP-BREACH-WO-1',
      day: 42,
      yearIndex: 0,
      phase: 'night',
      code: 'SPRAY_STOP_BREACH',
      message: 'Spray WO-1 worked through rain cutoff on F-001',
    };
    const once = recordSprayStopBreachViolations({
      ...base,
      notices: [notice, notice],
    });
    const violations = once.extendedSystems?.compliance?.violations ?? [];
    expect(violations.filter((entry) => entry.day === 42).length).toBe(1);
    expect(
      recordSprayStopBreachViolations(once).extendedSystems?.compliance
        ?.violations?.length,
    ).toBe(1);
  });

  test('starting fleet carries fuel and fields carry stone load', () => {
    const state = buildStartingState(catalog);
    const fuelled = state.machinery.machines.filter(
      (machine) => machine.fuelTankL !== undefined,
    );
    expect(fuelled.length).toBeGreaterThan(0);
    for (const machine of fuelled) {
      expect(machine.fuelCapacityL).toBeGreaterThan(0);
      expect(machine.fuelGrade).toBe('summer');
      expect(machine.fuelTankL).toBeLessThanOrEqual(machine.fuelCapacityL ?? 0);
    }
    for (const field of state.fields) {
      expect(field.stoneLoad).toBeGreaterThanOrEqual(0);
      expect(field.stoneLoad).toBeLessThanOrEqual(3);
    }
  });

  test('event drivers and scenarios are registered', () => {
    const ids = new Set(LIFECYCLE_DRIVERS.map((driver) => driver.id));
    for (const id of [
      'compound_disaster_year',
      'heat_dome_response',
      'nuisance_complaint',
      'credit_response',
      'flood_response',
    ] as const) {
      expect(ids.has(id)).toBe(true);
    }
    const scenarioIds = new Set(SCENARIOS.map((scenario) => scenario.id));
    expect(scenarioIds.has('compound-disaster-year')).toBe(true);
    expect(scenarioIds.has('flood-response-year')).toBe(true);
  });

  test('a storm drops the grid, damages structures and opens an incident', () => {
    const stormCatalog: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'derecho',
          name: 'Derecho',
          trigger: 'weather',
          annual_probability: 1,
          duration_ticks: 4,
          severity: 'high',
          affected_systems: ['weather'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(stormCatalog);
    const initial = buildStartingState(catalog);
    const state = {
      ...initial,
      clock: {
        ...initial.clock,
        yearIndex: 0,
        day: 100,
        phase: 'night' as const,
        ticks: 400,
      },
    };
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'storm-hook',
    });
    expect(next.extendedSystems?.power?.gridUp).toBe(false);
    expect(next.extendedSystems?.power?.cause).toBe('derecho');
    expect(
      next.extendedSystems?.incidents?.some(
        (incident) => incident.kind === 'power_outage',
      ),
    ).toBe(true);
    expect(
      next.structures.some(
        (structure, index) =>
          structure.condition < (initial.structures[index]?.condition ?? 0),
      ),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'STORM_GRID_OUTAGE'),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'STRUCTURE_STORM_DAMAGE'),
    ).toBe(true);
  });

  test('a flood opens an incident and debits exposed assets', () => {
    const floodCatalog: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'flood',
          name: 'Flash flood',
          trigger: 'weather',
          annual_probability: 1,
          duration_ticks: 12,
          severity: 'high',
          affected_systems: ['agronomy'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(floodCatalog);
    const initial = buildStartingState(catalog);
    const saturatedFields = initial.fields.map((field) => ({
      ...field,
      rainMmLast48h: 100,
      soil: { ...field.soil, waterMm: saturationWaterMm(field.soil) },
    }));
    const base = { ...initial, fields: saturatedFields };
    let floodDay = 0;
    for (let day = 1; day <= 365; day += 1) {
      if (
        floodLiveBandForState({
          state: base,
          seed: 'flood-hook',
          yearIndex: 0,
          day,
        }).exceed
      ) {
        floodDay = day;
        break;
      }
    }
    expect(floodDay).toBeGreaterThan(0);
    const startTick = (floodDay - 1) * 4 + 3;
    const state = {
      ...base,
      clock: {
        ...initial.clock,
        yearIndex: 0,
        day: floodDay,
        phase: 'night' as const,
        ticks: startTick,
      },
    };
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'flood-hook',
    });
    const floodEvent = next.events.find((event) => event.eventId === 'flood');
    expect(floodEvent?.expiresAtTick).toBe(
      startTick + majorFloodDurationTicks(4),
    );
    expect(
      next.extendedSystems?.incidents?.some(
        (incident) => incident.kind === 'flood',
      ),
    ).toBe(true);
    // Onset night opens the incident and alert but does not damage assets yet.
    expect(
      next.notices.some((notice) => notice.code === 'FLOOD_ASSET_DAMAGE'),
    ).toBe(false);
    expect(
      next.machinery.machines.every(
        (machine, index) =>
          machine.condition ===
          (initial.machinery.machines[index]?.condition ?? 0),
      ),
    ).toBe(true);
    // A later night with the same open incident charges exposure.
    const laterClock = {
      ...state.clock,
      phase: 'night' as const,
      ticks: startTick + 4,
    };
    const later = system.run(
      { ...next, clock: laterClock },
      { completedClock: laterClock, seed: 'flood-hook' },
    );
    expect(
      later.notices.some((notice) => notice.code === 'FLOOD_ASSET_DAMAGE'),
    ).toBe(true);
    expect(
      later.machinery.machines.some(
        (machine, index) =>
          machine.condition <
          (initial.machinery.machines[index]?.condition ?? 0),
      ),
    ).toBe(true);
  });

  test('compound disaster driver arms a campaign', () => {
    const state = buildStartingState(catalog);
    const driven = environmentalEventDriverState(
      state,
      'compound_disaster_year',
    );
    expect(driven.runConfig?.activeDisasterCampaign?.campaignId).toBe(
      'wind_hail_flood_replant',
    );
  });
});
