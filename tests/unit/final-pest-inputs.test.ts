/** Acceptance: amendment duration/idempotency/alerts and crop-protection hard blocks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  DUPLICATE_SPRAY,
  duplicateSprayForField,
  LABEL_RATE_EXCEEDED,
  labelRateExceeded,
} from '../../src/farmbench/engine/application-constraints.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE,
  AMENDMENT_PROFILES,
  amendmentAlerts,
  amendmentDurationDays,
  amendmentPriceCentsPerAcre,
  applySoilAmendment,
  isActiveAmendment,
} from '../../src/farmbench/engine/soil-amendments.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { fieldWorkToolEntries } from '../../src/farmbench/tools/registry/field-work.ts';

// @lat: [[unit#Unit test suite#final-pest-inputs]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function sprayTool() {
  const entry = fieldWorkToolEntries.find(
    (item) => item.tool.name === 'spray_field',
  );
  if (entry === undefined) throw new Error('missing spray_field tool');
  return entry.tool;
}

function scouted(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              ...field.cropStand,
              cropId: 'corn',
              stage: 'vegetative',
            },
            scoutingHistory: [
              {
                id: 'SCOUT-FRESH',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                pressure: 0.9,
                uncertainty: 0.08,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.2,
                  currentPressure: 0.9,
                  profileId: 'corn_rootworm',
                },
              },
              // A herbicide booking needs its own weed-guild threshold
              // decision: the pest scout above cannot unlock a weed spray.
              {
                id: 'SCOUT-WEED',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                pressure: 0.9,
                uncertainty: 0.08,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.18,
                  currentPressure: 0.9,
                  profileId: 'waterhemp',
                },
              },
            ],
          }
        : field,
    ) as FarmState['fields'],
  };
}

describe('final inputs: biochar keeps its authored duration', () => {
  test('durationDays survives the capped expiry stamp', () => {
    const clock = { ...buildStartingState(catalog).clock, day: 100 };
    const result = applySoilAmendment(
      buildStartingState(catalog),
      FIELD,
      'biochar',
      clock,
    );
    if (!result.ok) throw new Error(result.code);
    const record = result.state.fields.find((f) => f.id === FIELD)
      ?.amendments?.[0];
    if (record === undefined) throw new Error('missing amendment record');
    expect(amendmentDurationDays(record)).toBe(730);
    expect(record.untilDay).toBeLessThanOrEqual(730);
    expect(
      isActiveAmendment(record, { ...clock, yearIndex: 2, day: 100 }),
    ).toBe(true);
  });
});

describe('final inputs: duplicate application and stale-waste penalty', () => {
  test('the same application on the same stamp is idempotent', () => {
    const state = buildStartingState(catalog);
    const clock = state.clock;
    const first = applySoilAmendment(state, FIELD, 'compost', clock);
    if (!first.ok) throw new Error(first.code);
    const second = applySoilAmendment(first.state, FIELD, 'compost', clock);
    if (!second.ok) throw new Error(second.code);
    expect(second.data.costCents).toBe(0);
    expect(
      second.state.fields.find((f) => f.id === FIELD)?.amendments,
    ).toHaveLength(1);
  });

  test('stacking a third active application books the published waste penalty', () => {
    let state = buildStartingState(catalog);
    for (const day of [1, 2, 3]) {
      const result = applySoilAmendment(state, FIELD, 'mycorrhizal_inoculant', {
        ...state.clock,
        day,
      });
      if (!result.ok) throw new Error(result.code);
      state = { ...result.state, clock: { ...result.state.clock, day } };
      if (day === 3) {
        expect(result.data.overApplicationPenaltyCents).toBe(
          Math.max(
            1,
            Math.round(
              state.fields[0]!.acres *
                AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE,
            ),
          ),
        );
      }
    }
    const alerts = amendmentAlerts(state);
    expect(alerts.some((alert) => alert.id.includes('over_applied'))).toBe(
      true,
    );
    // The over-application alert points at the status read, not at the apply
    // that caused the penalty (BIO-15).
    const overApplied = alerts.find((alert) =>
      alert.id.includes('over_applied'),
    );
    expect(overApplied?.enablingTool).toBe('get_amendment_status');
  });

  test('an expiring biological raises an expiry alert', () => {
    const state = buildStartingState(catalog);
    const clock = state.clock;
    const applied = applySoilAmendment(
      state,
      FIELD,
      'mycorrhizal_inoculant',
      clock,
    );
    if (!applied.ok) throw new Error(applied.code);
    const nearExpiry = {
      ...applied.state,
      clock: {
        ...clock,
        yearIndex: 0,
        day:
          clock.day +
          AMENDMENT_PROFILES.mycorrhizal_inoculant.persistenceDays -
          5,
      },
    };
    expect(
      amendmentAlerts(nearExpiry).some((alert) =>
        alert.id.includes('expiring'),
      ),
    ).toBe(true);
  });
});

describe('final inputs: seed treatment rides the seed lot into planting', () => {
  test('a treated seed lot stamps a prepaid seed_treatment amendment at planting', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find((candidate) => candidate.id === FIELD);
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    if (field === undefined || corn === undefined)
      throw new Error('missing corn');
    const rate = corn.planting.seed_rates[0];
    if (rate === undefined) throw new Error('missing seed rate');
    const lotId = 'SEED-TREATED-LOT';
    const treated: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: lotId,
          productId: 'seed-corn',
          quantity: rate.quantity * field.acres,
          unit: rate.unit,
          valueCents: 0,
          seedLot: { lotKey: 'TREATED', seedTreatment: 'biological' },
        } as FarmState['inventory'][number],
      ],
    };
    const order = {
      id: 'WO-PLANT-TREATED',
      operation: 'plant',
      fieldId: FIELD,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: rate.quantity * field.acres,
        seedUnit: rate.unit,
        populationFactor: 1,
        seedLotId: lotId,
      },
    } as WorkOrderState;
    const withOrder: FarmState = {
      ...treated,
      workOrders: [...treated.workOrders, order],
    };
    const planted = applyCropWorkOrderCompletion(
      withOrder,
      order,
      catalog.crops,
      treated.clock,
    );
    const amendments = planted.fields.find(
      (item) => item.id === FIELD,
    )?.amendments;
    expect(
      amendments?.some((record) => record.amendmentId === 'seed_treatment'),
    ).toBe(true);
  });
});

describe('final inputs: catalog price authority', () => {
  test('engine-only amendments are catalog products and the catalog is the price authority', () => {
    for (const id of [
      'compost',
      'biochar',
      'mycorrhizal_inoculant',
      'seed_treatment',
    ] as const) {
      const product = catalog.products.products.find((p) => p.id === id);
      expect(product).toBeDefined();
      expect(product?.category).toBe('soil_amendment');
      expect(product?.base_price.unit).toBe('acre');
      expect(product?.base_price.amount_cents).toBe(
        amendmentPriceCentsPerAcre(id, catalog.products),
      );
      expect(product?.provenance.confidence).toBe('low');
    }
  });
});

describe('final inputs: crop-protection hard blocks', () => {
  test('an over-rate booking is priced in standard mode (no handler hard block)', () => {
    expect(labelRateExceeded(3, 2.5)).toBe(true);
    expect(labelRateExceeded(2.5, 2.5)).toBe(false);
    const result = sprayTool().invoke(scouted(buildStartingState(catalog)), {
      fieldId: FIELD,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 3,
    });
    // The handler no longer pre-blocks over-rate: the booking label policy
    // prices MAX_RATE in standard mode and refuses it in strict mode.
    expect(result.code).not.toBe(LABEL_RATE_EXCEEDED);
  });

  test('a repeat spray inside the window is refused with DUPLICATE_SPRAY', () => {
    // The prior pass landed three days ago, so today's scout post-dates it and
    // the re-treatment gate does not shadow the duplicate refusal.
    const seeded = buildStartingState(catalog);
    const base = scouted({
      ...seeded,
      clock: { ...seeded.clock, day: 10 },
    });
    const ordinal = base.clock.yearIndex * 365 + base.clock.day;
    const prior = {
      id: 'WO-DUP',
      operation: 'spray',
      fieldId: FIELD,
      status: 'complete',
      lastProgressTick: (ordinal - 3) * 4,
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    } as WorkOrderState;
    const state = { ...base, workOrders: [...base.workOrders, prior] };
    expect(
      duplicateSprayForField(
        state.workOrders,
        FIELD,
        'herbicide-broadleaf',
        ordinal,
      ),
    ).toBe(true);
    expect(
      sprayTool().invoke(state, {
        fieldId: FIELD,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      }).code,
    ).toBe(DUPLICATE_SPRAY);
  });
});
