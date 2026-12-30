/** Flood waterlogging remediation: pond gating, pump, targeted replant, flood arm. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { majorFloodYieldFactor } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  DROWN_POND_MM,
  evaluateCropKillGates,
} from '../../../src/farmbench/engine/crop-kill-gates.ts';
import {
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import {
  createEventSystem,
  isEventActive,
} from '../../../src/farmbench/engine/events.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { fieldTrafficabilityReason } from '../../../src/farmbench/engine/observe-views.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldTrafficableForWork,
  pondDepthMmForField,
  TRAFFICABILITY_POND_MM,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'flood-remediation-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function failedCornStand() {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    }),
    stage: 'failed' as const,
    deathCause: 'drown' as const,
  };
}

function activeFloodState(state: FarmState, day = 100): FarmState {
  const startTick = (day - 1) * 4;
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex: 0,
      day,
      phase: 'morning',
      ticks: startTick,
    },
    events: [
      ...state.events,
      {
        id: 'EV-FLOOD-REMEDIATION',
        eventId: 'flood',
        name: 'Test flood',
        yearIndex: 0,
        day,
        phase: 'morning',
        startTick,
        expiresAtTick: startTick + 64,
        severity: 'high',
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

describe('flood waterlogging remediation', () => {
  test('major flood yield factor applies the calibrated lowland band', () => {
    expect(majorFloodYieldFactor('C')).toBe(0);
    expect(majorFloodYieldFactor('B')).toBe(0.5);
    expect(majorFloodYieldFactor('A')).toBe(0.75);
  });

  test('pond depth gates trafficability and drowns a young stand in one storm', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const wet = {
      ...field,
      drainage: {
        acres: field.acres,
        tileInstalled: false,
        tile: null,
        wetSpotFraction: 0.2,
        waterwayFraction: 0.05,
      },
    };
    const pond = pondDepthMmForField(wet.drainage, 150 / 4, 8);
    expect(pond).toBeGreaterThanOrEqual(DROWN_POND_MM);
    expect(
      fieldTrafficableForWork({
        ...wet,
        soil: { ...field.soil, waterMm: field.soil.wiltingPointMm },
        drainage: { ...wet.drainage, pondDepthMm: TRAFFICABILITY_POND_MM },
      }),
    ).toBe(false);
    const verdict = evaluateCropKillGates({
      stage: 'emergence',
      cropId: 'corn',
      phase: 'morning',
      pondDepthMm: pond,
    });
    expect(verdict.killCause).toBe('drown');
  });

  test('trafficability reason names the active flood instead of contradicting it', () => {
    const flooded = activeFloodState(base());
    const field = flooded.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const dry = activeFloodState({
      ...flooded,
      fields: [
        {
          ...field,
          soil: { ...field.soil, waterMm: field.soil.wiltingPointMm },
        },
      ],
    });
    expect(
      fieldTrafficabilityReason(
        dry,
        dry.fields[0] as FarmState['fields'][number],
      ),
    ).toBe('flood');
  });

  test('pump lowers pond depth and soil water and reports affected fields', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const wet: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          drainage: {
            acres: field.acres,
            tileInstalled: false,
            tile: null,
            wetSpotFraction: 0.2,
            waterwayFraction: 0.05,
            pondDepthMm: 4,
          },
          soil: { ...field.soil, waterMm: field.soil.fieldCapacityMm },
        },
      ],
    };
    const opened = openIncident(wet, 'flood', wet.clock, SEED);
    if (!opened.ok) throw new TypeError('open failed');
    const result = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'pump',
      opened.state.clock,
      [field.id],
    );
    if (!result.ok) throw new TypeError('pump failed');
    const after = result.state.fields[0];
    expect(after?.drainage?.pondDepthMm).toBeLessThan(4);
    expect(after?.soil.waterMm).toBeLessThan(field.soil.fieldCapacityMm);
    expect(result.data.affectedFieldIds).toEqual([field.id]);
  });

  test('an armed flood auto-opens a flood incident', () => {
    const state = activeFloodState(base());
    const floodOnly: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'flood',
          name: 'Flash flood',
          trigger: 'weather',
          annual_probability: 0,
          duration_ticks: 12,
          severity: 'high',
          affected_systems: ['agronomy'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const next = createEventSystem(floodOnly).run(state, {
      completedClock: state.clock,
      seed: SEED,
    });
    expect(
      next.extendedSystems?.incidents?.some(
        (incident) =>
          incident.kind === 'flood' &&
          incident.eventId === 'EV-FLOOD-REMEDIATION',
      ),
    ).toBe(true);
    expect(
      next.notices.some((notice) =>
        notice.code.startsWith('INCIDENT_FLOOD_OPENED'),
      ),
    ).toBe(true);
  });

  test('replant_field targets a named field and clears the death cause', () => {
    const state = base();
    const first = state.fields[0];
    if (first === undefined) {
      throw new TypeError('missing fields');
    }
    const withFailed: FarmState = {
      ...state,
      fields: [
        { ...first, id: 'F-A', cropStand: failedCornStand() },
        { ...first, id: 'F-B', cropStand: failedCornStand() },
      ],
    };
    const opened = openIncident(
      withFailed,
      'replant_squeeze',
      withFailed.clock,
      SEED,
    );
    if (!opened.ok) throw new TypeError('open failed');
    const seeded = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'order_seed',
      opened.state.clock,
      ['F-B'],
    );
    if (!seeded.ok) throw new TypeError('order_seed failed');
    const replanted = respondToIncident(
      seeded.state,
      opened.data.incidentId,
      'replant_field',
      seeded.state.clock,
      ['F-B'],
    );
    if (!replanted.ok) throw new TypeError('replant failed');
    const target = replanted.state.fields.find((field) => field.id === 'F-B');
    expect(target?.cropStand?.stage).toBe('planted');
    expect(target?.cropStand?.deathCause).toBeUndefined();
    const other = replanted.state.fields.find((field) => field.id === 'F-A');
    expect(other?.cropStand?.stage).toBe('failed');
  });

  test('get_replant_advice recommends replanting a failed stand', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const withFailed: FarmState = {
      ...state,
      fields: [{ ...field, cropStand: failedCornStand() }],
    };
    const tool = findTool('get_replant_advice');
    if (tool === undefined) throw new TypeError('missing tool');
    const result = tool.invoke(withFailed, { fieldId: field.id });
    const data = result.data as {
      replantRecommended: boolean;
      failedStand: boolean;
    };
    expect(data.replantRecommended).toBe(true);
    expect(data.failedStand).toBe(true);
  });

  test('untitled fields read a null tile condition in drainage tools', async () => {
    const run = await createRun({ seed: 'flood-null-condition' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const tool = findTool('get_drainage_status');
    if (tool === undefined) throw new TypeError('missing tool');
    const result = tool.invoke(run.state, { fieldId });
    const rows = (result.data as { fields: { tileConditionPct: unknown }[] })
      .fields;
    expect(rows[0]?.tileConditionPct).toBeNull();
  });

  test('floodScenario arms a fixed-seed major flood', async () => {
    const run = await createRun({
      seed: '1',
      floodScenario: { startDay: 40 },
    });
    const armed = run.state.events.find((event) =>
      event.id.includes('-armed-flood-40'),
    );
    expect(armed).toBeDefined();
    expect(armed?.expiresAtTick).toBeGreaterThan(armed?.startTick ?? 0);
    const afterStart = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: 40,
        ticks: (40 - 1) * 4,
      },
    };
    expect(
      isEventActive(afterStart.events, 'flood', afterStart.clock.ticks),
    ).toBe(true);
  });
});
