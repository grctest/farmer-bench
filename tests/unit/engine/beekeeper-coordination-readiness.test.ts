/**
 * Regression tests for the beekeeper-coordination / bloom-spray readiness
 * findings: live foraging detection, sprayed-field notice coordination,
 * notice binding, harvest yield factor, observation readouts and the
 * pollinator spray-status tool.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  coloniesForagingField,
  createApiarySystem,
  foragingColoniesNearField,
} from '../../../src/farmbench/engine/bees.ts';
import { harvestBeeHazardFactor } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { beeHazardYieldFactor } from '../../../src/farmbench/engine/crop-quality.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  bindPollinatorNoticeToOrder,
  notifyPollinators,
  pollinatorNoticeActive,
  pollinatorNoticeDaysRemaining,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Starting state with one established, live colony. */
function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    apiary: [
      {
        colony: {
          id: 'B-001',
          population: 20000,
          healthPct: 77,
          honeyKg: 0,
          miteLevel: 0.1,
          waterL: 4,
        },
        valueCents: 25000,
        placement: 'spray_adjacent',
        placementFactor: 1,
      },
    ] as unknown as FarmState['apiary'],
  };
}

function floweringField(state: FarmState, index = 0): FarmState {
  const stand = {
    ...createCropStand({
      cropId: 'canola',
      baseTempC: 5,
      gddTarget: 1200,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    }),
    stage: 'flowering' as const,
  };
  return {
    ...state,
    fields: state.fields.map((field, position) =>
      position === index ? { ...field, cropStand: stand } : field,
    ),
  };
}

function activeSpray(state: FarmState, fieldId: string): FarmState {
  return {
    ...state,
    workOrders: [
      ...state.workOrders,
      {
        id: 'WO-spray-1',
        operation: 'spray',
        fieldId,
        acres: 1,
        machineId: 'sprayer',
        operatorId: 'operator',
        priority: 0,
        createdTick: 0,
        dueDay: null,
        status: 'active',
        progressPct: 50,
        totalDistanceKm: 1,
        remainingDistanceKm: 0.5,
        areaRateAcH: 10,
        startedTick: 1,
        lastProgressTick: state.clock.ticks,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
      } as unknown as FarmState['workOrders'][number],
    ],
  };
}

describe('foraging colonies are live and adjacent', () => {
  test('a dead colony or a yard hive is not a bloom-spray foraging hazard', () => {
    const state = base();
    expect(coloniesForagingField(state, state.fields[0]?.id ?? 'F-001')).toBe(
      true,
    );
    const dead = {
      ...state,
      apiary: state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, population: 0 },
      })),
    } as FarmState;
    expect(coloniesForagingField(dead, state.fields[0]?.id ?? 'F-001')).toBe(
      false,
    );
    const yard = {
      ...state,
      apiary: state.apiary.map((entry) => ({
        ...entry,
        placement: 'yard' as const,
      })),
    } as FarmState;
    expect(coloniesForagingField(yard, state.fields[0]?.id ?? 'F-001')).toBe(
      false,
    );
    const seamed = {
      ...yard,
      apiarySeams: [{ colonyId: 'B-001', fieldId: state.fields[0]?.id }],
    } as FarmState;
    expect(
      foragingColoniesNearField(seamed, state.fields[0]?.id ?? 'F-001'),
    ).toHaveLength(1);
  });
});

describe('sprayed-field notice coordination', () => {
  test('a notice on the sprayed field counts even when the colony is seamed elsewhere', () => {
    const state = floweringField(base());
    const fieldA = state.fields[0]?.id ?? 'F-001';
    const fieldB = state.fields[1]?.id ?? 'F-002';
    const seamed = {
      ...state,
      apiarySeams: [{ colonyId: 'B-001', fieldId: fieldB }],
    } as FarmState;
    const notified = notifyPollinators(seamed, fieldA, 'B-001', seamed.clock);
    expect(notified.ok).toBe(true);
    if (!notified.ok) return;
    const withOrder = activeSpray(notified.state, fieldA);
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const after = system.run(withOrder, {
      completedClock: withOrder.clock,
      seed: 'coordination-field',
    }) as FarmState;
    expect(after.apiary[0]?.colony.healthPct).not.toBeLessThan(77);
    expect(
      after.notices.some((notice) => notice.code === 'BEEKEEPER_FALLOUT'),
    ).toBe(false);
  });
});

describe('pollinator notice lifecycle', () => {
  test('notify works before any sprayer registration and validates apiaryId', () => {
    const state = base();
    const created = notifyPollinators(
      state,
      state.fields[0]?.id ?? 'F-001',
      'B-001',
      state.clock,
    );
    expect(created.ok).toBe(true);
    const bad = notifyPollinators(
      state,
      state.fields[0]?.id ?? 'F-001',
      'B-missing',
      state.clock,
    );
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.code).toBe('UNKNOWN_APIARY');
    const empty = notifyPollinators(
      state,
      state.fields[0]?.id ?? 'F-001',
      '',
      state.clock,
    );
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.code).toBe('UNKNOWN_APIARY');
  });

  test('a bound notice covers only the order it was bound to', () => {
    const state = base();
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const created = notifyPollinators(state, fieldId, 'B-001', state.clock);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const bound = bindPollinatorNoticeToOrder(
      created.state,
      fieldId,
      'WO-A',
      state.clock,
    );
    expect(pollinatorNoticeActive(bound, fieldId, state.clock, 'WO-A')).toBe(
      true,
    );
    expect(pollinatorNoticeActive(bound, fieldId, state.clock, 'WO-B')).toBe(
      false,
    );
    expect(
      pollinatorNoticeDaysRemaining(bound, fieldId, state.clock),
    ).not.toBeNull();
  });
});

describe('bloom harvest bee-hazard factor', () => {
  test('scales with live hives and halves when a notice covered the spray', () => {
    expect(
      beeHazardYieldFactor({
        sprayedAtBloom: true,
        coloniesForaging: true,
        effectiveHives: 1,
      }),
    ).toBe(0.88);
    expect(
      beeHazardYieldFactor({
        sprayedAtBloom: true,
        coloniesForaging: true,
        effectiveHives: 1,
        coordinated: true,
      }),
    ).toBe(0.94);
    expect(
      beeHazardYieldFactor({
        sprayedAtBloom: false,
        coloniesForaging: true,
        effectiveHives: 1,
      }),
    ).toBe(1);
  });

  test('harvest reads the notice covering the bloom spray day', () => {
    const baseState = base();
    const healthy: FarmState = {
      ...baseState,
      apiary: baseState.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, healthPct: 100 },
      })) as unknown as FarmState['apiary'],
    };
    const state = floweringField(healthy);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const dayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const notified = notifyPollinators(state, fieldId, 'B-001', state.clock);
    if (!notified.ok) throw new Error('notify failed');
    const sprays = [
      {
        productId: 'insecticide-generic',
        growthStageAtApplication: 'flowering',
        completedOrdinal: dayOrdinal,
      },
    ];
    const coordinated = harvestBeeHazardFactor({
      state: notified.state,
      sprays,
      clock: state.clock,
      fieldId,
    });
    const careless = harvestBeeHazardFactor({
      state,
      sprays,
      clock: state.clock,
      fieldId,
    });
    expect(coordinated.factor).toBe(0.94);
    expect(careless.factor).toBe(0.88);
  });
});

describe('agent-facing pollinator readouts', () => {
  test('a pre-spray alert fires on flowering hives with no notice', () => {
    const state = floweringField(base());
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const alertId = `crop:pollinator_notice_required:${fieldId}`;
    const before = buildObservation(state, { seed: 'test-seed' });
    expect(before.alerts.some((alert) => alert.id === alertId)).toBe(true);
    const notified = notifyPollinators(state, fieldId, 'B-001', state.clock);
    if (!notified.ok) throw new Error('notify failed');
    const after = buildObservation(notified.state, { seed: 'test-seed' });
    expect(after.alerts.some((alert) => alert.id === alertId)).toBe(false);
  });

  test('observation publishes per-field label previews with POLLINATOR reasons', () => {
    const state = floweringField(base());
    const observed = buildObservation(state, { seed: 'test-seed' });
    const gates = (
      observed.v6 as unknown as {
        fieldLabelGates?: readonly {
          fieldId: string;
          products: readonly {
            productId: string;
            reasons: readonly string[];
          }[];
        }[];
      }
    )?.fieldLabelGates;
    expect(gates).toBeDefined();
    const row = gates?.find((entry) => entry.fieldId === state.fields[0]?.id);
    expect(row).toBeDefined();
    expect(
      row?.products.some((product) => product.reasons.includes('POLLINATOR')),
    ).toBe(true);
  });

  test('get_spray_stop_status and get_bee_spray_status publish pollinator state', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    const stop = await invokeTool(session, 'get_spray_stop_status', {
      fieldId: 'F-001',
    });
    expect(stop.code).toBe('OK');
    expect((stop.data as Record<string, unknown>)['pollinator']).toBeDefined();
    const bee = await invokeTool(session, 'get_bee_spray_status', {
      fieldId: 'F-001',
    });
    expect(bee.code).toBe('OK');
    const data = bee.data as Record<string, unknown>;
    expect(data['fieldId']).toBe('F-001');
    expect(typeof data['pollinatorNoticeActive']).toBe('boolean');
  });
});
