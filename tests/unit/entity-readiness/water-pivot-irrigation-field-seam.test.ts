/** Entity-readiness regressions for the pivot x water-right x field seam (SEAM-01..SEAM-16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { ZONE_DE_OPS } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  PIVOT_SERVICE_COST_CENTS,
  servicePivot,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  applyIrrigateCompletion,
  checkIrrigationFeasibility,
  wellCapacityMm,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import { createIrrigateWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';
const SEED = 'pivot-seam-regressions';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ReturnType<ReturnType<typeof findTool>['invoke']> {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function withRiverRight(state: FarmState): FarmState {
  const bought = invoke('buy_water_right', state, {
    fieldId: FIELD_ID,
    sourceId: 'river_surface_right',
  });
  if (bought.code !== 'OK') throw new TypeError(`buy failed: ${bought.code}`);
  return bought.state;
}

function irrigationOrder(state: FarmState, mm: number) {
  const created = createIrrigateWorkOrder(state, { fieldId: FIELD_ID, mm });
  if (created.code !== 'OK' && created.code !== 'QUEUED') {
    throw new TypeError(`irrigate order failed: ${created.code}`);
  }
  const order = created.state.workOrders.at(-1);
  if (order === undefined || order.effectData?.kind !== 'irrigate_field') {
    throw new TypeError('missing irrigation order');
  }
  return { state: created.state, order };
}

function settle(
  state: FarmState,
  order: NonNullable<ReturnType<typeof irrigationOrder>['order']>,
): FarmState {
  return applyIrrigateCompletion(
    state,
    order,
    order.effectData as Extract<
      NonNullable<typeof order.effectData>,
      { kind: 'irrigate_field' }
    >,
    state.clock,
  );
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

describe('SEAM-06 the VRI split prices each zone from its own soil water', () => {
  test('a wet zone retains a higher water channel than a dry zone', () => {
    const base = buildStartingState(catalog);
    const field = fieldOf(base);
    const stand = {
      ...createCropStand({
        cropId: 'corn_early',
        baseTempC: 10,
        gddTarget: 1_000,
        plantingDay: 100,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
      }),
      stage: 'flowering',
    } as NonNullable<FarmState['fields'][number]['cropStand']>;
    const zoneIds = (field.zones ?? []).map((zone) => zone.id);
    if (zoneIds.length < 2) throw new TypeError('expected two zones');
    const dryZoneId = zoneIds[0] as string;
    const wetZoneId = zoneIds[1] as string;
    const zoned: FarmState = {
      ...base,
      clock: clockAtTick(149 * 4 + 2),
      fields: base.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              zones: (candidate.zones ?? []).map((zone) => ({
                ...zone,
                cropStand: stand,
              })),
              zoneSoils: Object.fromEntries(
                Object.entries(candidate.zoneSoils ?? {}).map(
                  ([zoneId, soil]) => [
                    zoneId,
                    zoneId === dryZoneId
                      ? { ...soil, waterMm: soil.wiltingPointMm + 1 }
                      : {
                          ...soil,
                          waterMm: soil.fieldCapacityMm - 1,
                        },
                  ],
                ),
              ),
            }
          : candidate,
      ),
    };
    const ticked = runTick(
      zoned,
      [createAgronomySystem(10)],
      { seed: 'pivot-seam-vri-zones' },
      undefined,
      { allowPartialSystems: true },
    );
    const settled = fieldOf(ticked);
    const dryStand = settled.zones?.find(
      (zone) => zone.id === dryZoneId,
    )?.cropStand;
    const wetStand = settled.zones?.find(
      (zone) => zone.id === wetZoneId,
    )?.cropStand;
    expect(dryStand).toBeDefined();
    expect(wetStand).toBeDefined();
    expect(wetStand?.etDeficitFactor ?? 0).toBeGreaterThan(
      dryStand?.etDeficitFactor ?? 0,
    );
  }, 30_000);
});

describe('SEAM-07 failed-pass replant is reachable from the public tool', () => {
  test('manage_water_ops action:replant replants a failed stand once', () => {
    const base = buildStartingState(catalog);
    const field = fieldOf(base);
    const failedStand = {
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 1,
      plantingYear: 0,
      stage: 'failed',
      gddAccrued: 0,
      dailyQuality: 1,
      cumulativeQuality: 1,
      qualityAccumulator: null,
      qualityHistory: [],
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      sensitivities: [1, 1, 1, 1, 1, 1],
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    } as unknown as NonNullable<typeof field.cropStand>;
    const state: FarmState = {
      ...base,
      fields: base.fields.map((item) =>
        item.id === FIELD_ID ? { ...item, cropStand: failedStand } : item,
      ),
      inventory: [
        ...base.inventory,
        {
          id: 'seed-replant-0-1-corn',
          productId: 'seed-corn',
          quantity: 100,
          unit: 'kg',
          valueCents: 2_200,
          seedLot: { lotKey: 'seed-replant-0-1-corn' },
        } as never,
      ],
    };
    const first = invoke('manage_water_ops', state, {
      action: 'replant',
      fieldId: FIELD_ID,
    });
    expect(first.code).toBe('OK');
    expect(fieldOf(first.state).cropStand?.stage).toBe('planted');
    const second = invoke('manage_water_ops', first.state, {
      action: 'replant',
      fieldId: FIELD_ID,
    });
    expect(second.code).toBe('NO_FAILED_STAND');
    expect(second.state).toBe(first.state);
  });
});

describe('SEAM-08 pipeBurstIrrigationGate is the single live burst gate', () => {
  test('the exported gate is consumed by feasibility and completion', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const burst: FarmState = {
      ...base,
      fields: base.fields.map((item) =>
        item.id === FIELD_ID
          ? {
              ...item,
              burstUntilDay: base.clock.yearIndex * 365 + base.clock.day + 3,
            }
          : item,
      ),
    };
    const feasibility = checkIrrigationFeasibility({
      ...(burst.water === undefined ? {} : { water: burst.water }),
      field: fieldOf(burst),
      mm: 1,
      acres: fieldOf(burst).acres,
      yearIndex: burst.clock.yearIndex,
      day: burst.clock.day,
    });
    expect(feasibility.ok).toBe(false);
    if (!feasibility.ok) {
      expect(feasibility.code).toBe('PIPE_BURST_ACTIVE');
    }
    const { state: withOrder, order } = irrigationOrder(burst, 1);
    const settled = settle(withOrder, order);
    expect(
      settled.notices.some((notice) => notice.code === 'PIPE_BURST_ACTIVE'),
    ).toBe(true);
  });
});

describe('SEAM-05 inspect_pivot is advisory, never a free uniformity write', () => {
  test('a caller uniformityPct is echoed as ignored and never persisted', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const result = invoke('inspect_pivot', state, {
      fieldId: FIELD_ID,
      uniformityPct: 100,
    });
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
    const data = result.data as { ignoredArgs?: string[] };
    expect(data.ignoredArgs).toEqual(['uniformityPct']);
    expect(fieldOf(result.state).pivotUniformityPct).toBe(60);
  });

  test('service:true routes through the priced service and charges the fee', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const result = invoke('inspect_pivot', state, {
      fieldId: FIELD_ID,
      service: true,
    });
    expect(result.code).toBe('OK');
    expect(fieldOf(result.state).pivotUniformityPct).toBe(68);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - PIVOT_SERVICE_COST_CENTS,
    );
  });
});

describe('SEAM-11 servicePivot refusal code is pivot-specific', () => {
  test('a uniform pivot returns PIVOT_ALREADY_UNIFORM and posts nothing', () => {
    const base = buildStartingState(catalog);
    const uniform: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 100 } : field,
      ),
    };
    const result = servicePivot(uniform, FIELD_ID, uniform.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('PIVOT_ALREADY_UNIFORM');
    expect(result.state.finance.cashCents).toBe(uniform.finance.cashCents);
  });

  test('a clogged pivot still charges the fee and gains 8 points', () => {
    const base = buildStartingState(catalog);
    const clogged: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const result = servicePivot(clogged, FIELD_ID, clogged.clock);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(fieldOf(result.state).pivotUniformityPct).toBe(68);
      expect(result.state.finance.cashCents).toBe(
        clogged.finance.cashCents - PIVOT_SERVICE_COST_CENTS,
      );
    }
  });
});

describe('SEAM-04 zoned irrigation settles through the water-right authority once', () => {
  test('irrigate_run is not a zone DE op', () => {
    expect(ZONE_DE_OPS.has('irrigate_run')).toBe(false);
  });

  test('a zoned pass consumes the right, posts one event and one ledger entry', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const { state: withOrder, order } = irrigationOrder(base, 2);
    const settled = settle(withOrder, order);
    const water = settled.water;
    const right = (water?.rights ?? []).find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.usedMl ?? 0).toBeGreaterThan(0);
    const events = (water?.irrigationEvents ?? []).filter(
      (event) => event.id === `IRR-${order.id}`,
    );
    expect(events.length).toBe(1);
    expect(events[0]?.volumeMl ?? 0).toBeCloseTo(right?.usedMl ?? 0, 6);
    const utilities = settled.ledger.postings.filter((posting) =>
      posting.memo.startsWith(`Irrigate ${order.id}`),
    );
    expect(utilities.length).toBe(1);
    // Zone soil is the per-zone water authority, clamped by field capacity.
    for (const zoneSoil of Object.values(fieldOf(settled).zoneSoils ?? {})) {
      expect(zoneSoil.waterMm).toBeGreaterThan(0);
      expect(zoneSoil.waterMm).toBeLessThanOrEqual(
        zoneSoil.fieldCapacityMm + 1e-9,
      );
    }
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('a zoned field without a right is refused by the gate', () => {
    const base = buildStartingState(catalog);
    const feasibility = checkIrrigationFeasibility({
      water: { rights: [], wells: [], irrigationEvents: [] },
      field: fieldOf(base),
      mm: 2,
      acres: fieldOf(base).acres,
      yearIndex: base.clock.yearIndex,
      day: base.clock.day,
    });
    expect(feasibility.ok).toBe(false);
    if (!feasibility.ok) {
      expect(feasibility.code).toBe('NO_WATER_RIGHT');
    }
  });
});

describe('SEAM-09 a repeated completion is an idempotent no-op', () => {
  test('replaying the same order does not append a second event or debit', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const { state: withOrder, order } = irrigationOrder(base, 2);
    const once = settle(withOrder, order);
    const twice = settle(once, order);
    expect(twice).toBe(once);
    const events = (twice.water?.irrigationEvents ?? []).filter(
      (event) => event.id === `IRR-${order.id}`,
    );
    expect(events.length).toBe(1);
  });
});

describe('SEAM-12 saturation is re-checked at settlement', () => {
  test('a pass completed on a saturated field fails without charging', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const { state: withOrder, order } = irrigationOrder(base, 2);
    const saturated: FarmState = {
      ...withOrder,
      fields: withOrder.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              soil: { ...field.soil, waterMm: field.soil.fieldCapacityMm },
            }
          : field,
      ),
    };
    const settled = settle(saturated, order);
    const before = (saturated.water?.rights ?? []).reduce(
      (sum, right) => sum + right.usedMl,
      0,
    );
    const after = (settled.water?.rights ?? []).reduce(
      (sum, right) => sum + right.usedMl,
      0,
    );
    expect(after).toBe(before);
    expect(settled.ledger.postings.length).toBe(
      saturated.ledger.postings.length,
    );
    const notice = settled.notices.find(
      (entry) => entry.code === 'SOIL_SATURATED',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('advance_one_day');
    const failed = settled.workOrders.find(
      (candidate) => candidate.id === order.id,
    );
    expect(failed?.status).toBe('failed');
  });
});

describe('SEAM-02 the right acreage is re-checked at settlement', () => {
  test('a narrower legacy right refuses a wider completion', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const narrower: FarmState = {
      ...base,
      water: {
        ...(base.water ?? { rights: [], wells: [], irrigationEvents: [] }),
        rights: (base.water?.rights ?? []).map((right) =>
          right.id === `WR-${FIELD_ID}` ? { ...right, acres: 20 } : right,
        ),
      },
    };
    const { state: withOrder, order } = irrigationOrder(narrower, 2);
    const settled = settle(withOrder, order);
    const before = (narrower.water?.rights ?? []).reduce(
      (sum, right) => sum + right.usedMl,
      0,
    );
    const after = (settled.water?.rights ?? []).reduce(
      (sum, right) => sum + right.usedMl,
      0,
    );
    expect(after).toBe(before);
    const notice = settled.notices.find(
      (entry) => entry.code === 'WATER_RIGHT_ACREAGE_EXCEEDED',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('buy_water_right');
  });

  test('the state invariant rejects a right wider than its field', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const forged: FarmState = {
      ...base,
      water: {
        ...(base.water ?? { rights: [], wells: [], irrigationEvents: [] }),
        rights: (base.water?.rights ?? []).map((right) =>
          right.id === `WR-${FIELD_ID}`
            ? { ...right, acres: fieldOf(base).acres + 10 }
            : right,
        ),
      },
    };
    expect(() => assertStateInvariants(forged)).toThrow();
  });
});

describe('SEAM-16 settlement notices carry the next action', () => {
  test('the burst notice resolves repair_burst_pipe', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const burst: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              burstUntilDay: base.clock.yearIndex * 365 + base.clock.day + 3,
            }
          : field,
      ),
    };
    const { state: withOrder, order } = irrigationOrder(burst, 2);
    const settled = settle(withOrder, order);
    const notice = settled.notices.find(
      (entry) => entry.code === 'PIPE_BURST_ACTIVE',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('repair_burst_pipe');
  });
});

describe('SEAM-01 the implicit allowance adds no water-right NAV', () => {
  test('an implicit right contributes nothing to the water-right residual', () => {
    const base = buildStartingState(catalog);
    const order = irrigationOrder(base, 1);
    void order;
    const implicit: FarmState = {
      ...base,
      water: {
        rights: [
          {
            id: `WR-${FIELD_ID}`,
            sourceType: 'well',
            implicit: true,
            acres: fieldOf(base).acres,
            annualLimitMl: 25,
            usedMl: 0,
            priorityYear: base.clock.yearIndex,
          },
        ],
        wells: [],
        irrigationEvents: [],
      },
    };
    const purchased = withRiverRight(base);
    const navImplicit = computeNav(implicit).waterRights ?? 0;
    const navPurchased = computeNav(purchased).waterRights ?? 0;
    expect(navImplicit).toBe(0);
    expect(navPurchased).toBeGreaterThan(0);
  });
});

describe('SEAM-03 a pivot is a fixture with no separate book value', () => {
  test('servicing a pivot leaves the water-right NAV bucket unchanged', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const clogged: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const serviced = servicePivot(clogged, FIELD_ID, clogged.clock);
    expect(serviced.ok).toBe(true);
    if (serviced.ok) {
      expect(computeNav(serviced.state).waterRights ?? 0).toBe(
        computeNav(clogged).waterRights ?? 0,
      );
    }
  });
});

describe('SEAM-13 buy_water_right no longer advertises acres', () => {
  test('the provider schema omits acres', () => {
    const entry = exportToolSchemas().find(
      (candidate) => candidate.name === 'buy_water_right',
    );
    expect(entry).toBeDefined();
    const properties = (entry?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'acres')).toBe(false);
  });
});

describe('SEAM-15 an expired right is reported as expired at order time', () => {
  test('an expired held right returns WATER_RIGHT_EXPIRED', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const expired: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: base.clock.yearIndex + 5 },
      water: {
        ...(base.water ?? { rights: [], wells: [], irrigationEvents: [] }),
        rights: (base.water?.rights ?? []).map((right) =>
          right.id === `WR-${FIELD_ID}`
            ? { ...right, expiresYearIndex: base.clock.yearIndex + 1 }
            : right,
        ),
      },
    };
    const feasibility = checkIrrigationFeasibility({
      ...(expired.water === undefined ? {} : { water: expired.water }),
      field: fieldOf(expired),
      mm: 1,
      acres: fieldOf(expired).acres,
      yearIndex: expired.clock.yearIndex,
      day: expired.clock.day,
    });
    expect(feasibility.ok).toBe(false);
    if (!feasibility.ok) {
      expect(feasibility.code).toBe('WATER_RIGHT_EXPIRED');
    }
  });
});

describe('SEAM-10 the observation projects a surface right with its own drought cut', () => {
  test('flowPerHour matches the feasibility capacity for a surface right', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const field = fieldOf(base);
    const right = (base.water?.rights ?? []).find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    const well = (base.water?.wells ?? []).find(
      (candidate) => candidate.id === `WELL-${FIELD_ID}`,
    );
    if (right === undefined || well === undefined) {
      throw new TypeError('missing right/well');
    }
    const projection = fieldDecisionProjection(field, base, SEED, catalog) as {
      waterService?: { flowPerHour?: number };
    };
    const expectedLpm =
      (wellCapacityMm(well, field.acres, 0, right.sourceType, right.sourceId) *
        field.acres *
        4046.8564224) /
      1440;
    // The observation publishes litres per hour, not litres per minute.
    expect(projection.waterService?.flowPerHour ?? 0).toBeCloseTo(
      expectedLpm * 60,
      1,
    );
  });
});
