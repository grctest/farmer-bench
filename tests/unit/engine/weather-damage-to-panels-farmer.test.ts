/** Regression coverage for the weather-damage-to-panels environmental audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import {
  calibratedExtremeIdForCatalogEvent,
  catalogEventDisabledByPack,
} from '../../../src/farmbench/engine/calibrated-weather.ts';
import { convertFieldToEnergy } from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  armCatalogEvent,
  createEventSystem,
} from '../../../src/farmbench/engine/events.ts';
import { applyStructureWeatherDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { hailSwathIntensity } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function fieldIdForDay(seed: string, day: number, fieldId: string): number {
  return hailSwathIntensity({ seed, day, fieldId });
}

describe('weather-damage-to-panels regressions', () => {
  test('hail swath reaches the field energy installation, not fieldless yard structures', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(rich, 'F-001', 'solar', base.clock);
    if (!converted.ok) throw new Error('conversion failed');
    const seed = '1';
    let day = 1;
    for (let candidate = 1; candidate <= 365; candidate += 1) {
      if (fieldIdForDay(seed, candidate, 'F-001') > 0.5) {
        day = candidate;
        break;
      }
    }
    const clock = { ...base.clock, day };
    const withHit = applyStructureWeatherDamage(converted.state, {
      eventId: 'hail',
      severity: 1,
      clock,
      seed,
    });
    const energy = withHit.state.structures.find((structure) =>
      structure.id.startsWith('ENERGY-'),
    );
    const barn = withHit.state.structures.find(
      (structure) => structure.id === 'barn',
    );
    expect(energy?.condition ?? 100).toBeLessThan(100);
    expect(barn?.condition).toBe(
      base.structures.find((structure) => structure.id === 'barn')?.condition,
    );
  });

  test('armed catalog events apply structural damage once on their active tick', () => {
    const derecho: EventsCatalog['events'][number] = {
      id: 'derecho',
      name: 'Armed Derecho',
      trigger: 'weather',
      annual_probability: 0,
      duration_ticks: 4,
      severity: 'high',
      affected_systems: ['structures'],
    };
    const catalogWithArmed: EventsCatalog = {
      schema_version: 1,
      events: [derecho],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(catalogWithArmed);
    const initial = buildStartingState(catalog);
    const armed = armCatalogEvent(initial, derecho, 100);
    const event = armed.events.at(-1);
    if (event === undefined) throw new Error('missing armed event');
    const clock = {
      ...initial.clock,
      yearIndex: 0,
      day: 100,
      phase: 'morning' as const,
      ticks: event.startTick,
    };
    const next = system.run(
      { ...armed, clock },
      {
        completedClock: clock,
        seed: 'arm-probe',
      },
    );
    const barnBefore = initial.structures.find((item) => item.id === 'barn');
    const barnAfter = next.structures.find((item) => item.id === 'barn');
    expect(barnAfter?.condition ?? 100).toBeLessThan(
      barnBefore?.condition ?? 0,
    );
    const second = system.run(next, {
      completedClock: clock,
      seed: 'arm-probe',
    });
    expect(
      second.structures.find((item) => item.id === 'barn')?.condition,
    ).toBe(barnAfter?.condition);
  });

  test('fire burns one target structure without the generic storm double hit', () => {
    const fireCatalog: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'fire',
          name: 'Fire',
          trigger: 'accident',
          annual_probability: 1,
          duration_ticks: 1,
          severity: 'high',
          affected_systems: ['structures', 'finance'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(fireCatalog);
    const initial = buildStartingState(catalog);
    const clock = {
      ...initial.clock,
      yearIndex: 0,
      day: 100,
      phase: 'night' as const,
      ticks: 399,
    };
    const next = system.run(
      { ...initial, clock },
      {
        completedClock: clock,
        seed: 'fire-probe',
      },
    );
    const target = initial.structures[100 % initial.structures.length];
    if (target === undefined) throw new Error('missing target');
    for (const structure of initial.structures) {
      const after = next.structures.find((item) => item.id === structure.id);
      const lost =
        structure.condition - (after?.condition ?? structure.condition);
      expect(lost).toBe(structure.id === target.id ? 25 : 0);
    }
  });

  test('get_extreme_outlook resolves catalog aliases and rejects unknown ids', async () => {
    expect(calibratedExtremeIdForCatalogEvent('hail')).toBe('severe_hail');
    expect(catalogEventDisabledByPack('hail', ['derecho'])).toBe(true);
    expect(catalogEventDisabledByPack('storm', ['derecho'])).toBe(false);
    expect(
      catalog.events.events.find((event) => event.id === 'hail')
        ?.affected_systems,
    ).toContain('structures');

    const { createRun } = await import(
      '../../../src/farmbench/engine/facade.ts'
    );
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const outlook = await invokeTool(session, 'get_extreme_outlook', {
      eventId: 'hail',
      includeDeclaredTrigger: true,
    });
    expect(outlook.code).toBe('OK');
    const data = outlook.data as {
      eventId: string;
      catalogEventId: string;
      annualProbability: number;
      declaredTrigger?: string;
      enabled: boolean;
    };
    expect(data.eventId).toBe('severe_hail');
    expect(data.catalogEventId).toBe('hail');
    expect(data.annualProbability).toBeCloseTo(0.2, 6);
    expect(data.enabled).toBe(true);
    expect(data.declaredTrigger).toBeTruthy();

    const unknown = await invokeTool(session, 'get_extreme_outlook', {
      eventId: 'not_a_hazard',
    });
    expect(unknown.code).toBe('NOT_FOUND');
    expect((unknown.data as { rawCode?: string }).rawCode).toBe('UNKNOWN_ID');
  });

  test('storm-damaged structures are directly repairable and can be hardened', async () => {
    const initial = buildStartingState(catalog);
    const damaged = applyStructureWeatherDamage(initial, {
      eventId: 'derecho',
      severity: 1,
      structureIds: ['barn'],
      clock: initial.clock,
    }).state;
    const { createRun } = await import(
      '../../../src/farmbench/engine/facade.ts'
    );
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const cashRich = {
      ...damaged,
      finance: { ...damaged.finance, cashCents: 100_000_000 },
    };
    session.run = { ...session.run, state: cashRich };
    const repaired = await invokeTool(session, 'repair_structure', {
      structureId: 'barn',
      harden: true,
    });
    expect(repaired.code).toBe('OK');
    const barn = (session.run.state as typeof cashRich).structures.find(
      (structure) => structure.id === 'barn',
    );
    expect(barn?.stormProtected).toBe(true);
    expect(barn?.condition ?? 0).toBeGreaterThan(
      damaged.structures.find((structure) => structure.id === 'barn')
        ?.condition ?? 100,
    );
  });

  test('structure filter and field energy block are observable', async () => {
    const initial = buildStartingState(catalog);
    const rich = {
      ...initial,
      finance: { ...initial.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      'F-001',
      'solar',
      initial.clock,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const { createRun } = await import(
      '../../../src/farmbench/engine/facade.ts'
    );
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = { ...session.run, state: converted.state };

    const one = await invokeTool(session, 'get_structure_status', {
      structureId: 'barn',
    });
    expect(one.code).toBe('OK');
    expect(
      (one.data as { structures: { id: string }[] }).structures.map(
        (structure) => structure.id,
      ),
    ).toEqual(['barn']);
    const missing = await invokeTool(session, 'get_structure_status', {
      structureId: 'not-a-structure',
    });
    expect(missing.code).toBe('NOT_FOUND');
    expect((missing.data as { rawCode?: string }).rawCode).toBe('UNKNOWN_ID');

    const field = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    const row = (
      field.data as {
        fields: {
          energy?: {
            technology: string;
            siteId: string;
            conditionFactor: number;
          } | null;
        }[];
      }
    ).fields[0];
    expect(row?.energy?.technology).toBe('solar');
    expect(row?.energy?.siteId.startsWith('ENERGY-')).toBe(true);
    expect(row?.energy?.conditionFactor).toBe(1);

    const observation = await invokeTool(session, 'get_observation', {});
    const structures = (
      observation.data as {
        infrastructure?: { structures?: { capacityFactor?: number }[] };
      }
    ).infrastructure?.structures;
    expect(typeof structures?.[0]?.capacityFactor).toBe('number');
  });
});
