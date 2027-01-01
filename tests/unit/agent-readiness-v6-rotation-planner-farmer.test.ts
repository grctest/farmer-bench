/** Regressions for agent-readiness-v6 rotation-planner-farmer findings (R-01..R-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../../src/farmbench/engine/crop-completion.ts';
import {
  cropPlanLedgerVariance,
  latestCropPlan,
  recordCropPlan,
} from '../../src/farmbench/engine/crop-plan.ts';
import { refinedRotationQualityFactor } from '../../src/farmbench/engine/crop-quality.ts';
import {
  appendZoneHistory,
  plantZone,
  rotationPenaltyForZone,
  zoneHarvestYieldPerAcre,
  zoneStandPlanterParity,
} from '../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { plantingRotationQuality } from '../../src/farmbench/engine/field-history.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { buildZoneAlerts } from '../../src/farmbench/engine/zone-observability.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { providerVisibleTools } from '../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../src/farmbench/tools/registry-work-order-planting.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const found = providerVisibleTools().find((t) => t.name === name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
}

function cornField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

describe('R-01 strict rotation gate is reachable from plant_field', () => {
  test('schema admits rotationPolicy and strict aliases', () => {
    for (const args of [
      {
        field_id: 'F-1',
        crop_id: 'corn',
        seed_units: 1,
        rotationPolicy: 'strict',
      },
      { field_id: 'F-1', crop_id: 'corn', seed_units: 1, strictPolicy: true },
      { field_id: 'F-1', crop_id: 'corn', seed_units: 1, strict: true },
    ]) {
      const result = validateToolArgs(tool('plant_field'), args);
      expect(result.ok).toBe(true);
    }
  });

  test('dispatcher refuses strict on continuous corn and books advisory', async () => {
    const run = await createRun({ seed: 'v6-rotation-r01' });
    const session = createSession(run);
    const field = cornField(session.run.state);
    const crop = catalog.crops.crops.find((c) => c.id === 'corn');
    if (crop === undefined) throw new Error('missing corn');
    const rate = effectivePlantingSeedRate(crop);
    const seedUnits = Math.ceil(rate.quantity * field.acres);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                soil: { ...candidate.soil, temperatureC: 15 },
                fieldHistory: [
                  { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
                  { cropId: 'corn', yearIndex: 1, yieldPerAcre: 170 },
                ],
              }
            : candidate,
        ),
      },
    };
    const strict = await invokeTool(session, 'plant_field', {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits,
      rotationPolicy: 'strict',
      frostOverride: true,
    });
    expect(strict.code).toBe('ROTATION_REJECTED');
    const strictData = strict.data as {
      waitUntilYearIndex?: number;
      alternativeCropId?: string;
    };
    expect(strictData.waitUntilYearIndex).toBeDefined();
    expect(strictData.alternativeCropId).toBeDefined();

    const advisory = await invokeTool(session, 'plant_field', {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits,
      rotationPolicy: 'advisory',
      frostOverride: true,
    });
    expect(advisory.code).not.toBe('ROTATION_REJECTED');
    expect(['OK', 'QUEUED', 'INSUFFICIENT_INVENTORY']).toContain(advisory.code);
  });
});

describe('R-02 crop-plan ids stay unique across amendments', () => {
  test('amending two fields and re-amending one keeps ids unique and chained', () => {
    const state = buildStartingState(catalog);
    const first = state.fields[0];
    if (first === undefined) throw new Error('need a field');
    const second = { ...first, id: 'F-002' };
    const baseState: FarmState = { ...state, fields: [first, second] };
    const base = {
      cropId: 'corn',
      plannedAcres: 50,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const a1 = recordCropPlan(
      baseState,
      { ...base, fieldId: first.id },
      state.clock,
    );
    if (!a1.ok) throw new Error('a1 failed');
    const b1 = recordCropPlan(
      a1.state,
      { ...base, fieldId: second.id },
      state.clock,
    );
    if (!b1.ok) throw new Error('b1 failed');
    const a2 = recordCropPlan(
      b1.state,
      { ...base, fieldId: first.id, amend: true },
      state.clock,
    );
    if (!a2.ok) throw new Error('a2 failed');
    const b2 = recordCropPlan(
      a2.state,
      { ...base, fieldId: second.id, amend: true },
      state.clock,
    );
    if (!b2.ok) throw new Error('b2 failed');
    const a3 = recordCropPlan(
      b2.state,
      { ...base, fieldId: first.id, amend: true },
      state.clock,
    );
    if (!a3.ok) throw new Error('a3 failed');
    const plans = a3.state.extendedSystems?.cropPlans?.plans ?? [];
    expect(new Set(plans.map((plan) => plan.id)).size).toBe(plans.length);
    expect(a3.plan.id).not.toBe(a3.plan.supersedes);
    expect(a3.plan.revision).toBe(2);
  });
});

describe('R-03 zone crop history and rotation verdict are observable', () => {
  test('get_zone_detail publishes priorCropHistory and acceptance verdict', async () => {
    const run = await createRun({ seed: 'v6-rotation-r03' });
    const session = createSession(run);
    const field = cornField(session.run.state);
    const zone = (field.zones ?? [])[0];
    if (zone === undefined) throw new Error('need zone');
    const state = {
      ...session.run.state,
      fields: session.run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: (candidate.zones ?? []).map((z) =>
                z.id === zone.id
                  ? {
                      ...z,
                      cropId: 'potato',
                      priorCropHistory: [{ cropId: 'potato', yearIndex: 0 }],
                    }
                  : z,
              ),
            }
          : candidate,
      ),
    };
    session.run = { ...session.run, state };
    const result = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId: zone.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      priorCropHistory?: unknown[];
      rotationAcceptance?: { penaltyFactor?: number; reasons?: string[] };
    };
    expect(data.priorCropHistory).toEqual([{ cropId: 'potato', yearIndex: 0 }]);
    expect(data.rotationAcceptance?.penaltyFactor).toBeLessThan(1);
    expect((data.rotationAcceptance?.reasons ?? []).length).toBeGreaterThan(0);
  });

  test('buildZoneAlerts emits a zone rotation alert with a registered tool', () => {
    const state = buildStartingState(catalog);
    const field = cornField(state);
    const zone = (field.zones ?? [])[0];
    if (zone === undefined) throw new Error('need zone');
    const altered: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: (candidate.zones ?? []).map((z) =>
                z.id === zone.id
                  ? {
                      ...z,
                      cropId: 'potato',
                      priorCropHistory: [{ cropId: 'potato', yearIndex: 0 }],
                    }
                  : z,
              ),
            }
          : candidate,
      ),
    };
    const alerts = buildZoneAlerts(altered);
    const alert = alerts.find((item) => item.type === 'ZONE_ROTATION_ALERT');
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_crop_guide');
    expect(
      rotationPenaltyForZone(
        (altered.fields[0]?.zones ?? []).find((z) => z.id === zone.id) as never,
        'potato',
        0,
      ).penaltyFactor,
    ).toBeLessThan(1);
  });

  test('fresh zoned field returns an empty history, not a fabricated crop', async () => {
    const run = await createRun({ seed: 'v6-rotation-r03b' });
    const session = createSession(run);
    const field = cornField(session.run.state);
    const zone = (field.zones ?? [])[0];
    if (zone === undefined) throw new Error('need zone');
    const result = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId: zone.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { priorCropHistory?: unknown[] };
    expect(data.priorCropHistory).toEqual([]);
  });
});

describe('R-04 zoned harvest applies the continuous-corn ceiling', () => {
  test('year-3 corn zone matches the whole-field ceiling factor', () => {
    const stand = {
      cropId: 'corn',
      yieldPotentialPerAcre: 200,
      cumulativeQuality: 1,
    } as never;
    const history = [
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'corn', yearIndex: 1 },
    ];
    const first = zoneHarvestYieldPerAcre(stand);
    const continuous = zoneHarvestYieldPerAcre(stand, {
      fieldHistory: history,
    });
    expect(continuous.biologicalYieldPerAcre).toBeCloseTo(
      first.biologicalYieldPerAcre,
      6,
    );
    expect(continuous.harvestedYieldPerAcre).toBeCloseTo(
      first.harvestedYieldPerAcre * 0.9,
      6,
    );
  });
});

describe('R-05 rotation is priced once and legume credit is not doubled', () => {
  test('acceptance factor is not folded into planting seed quality', () => {
    const state = buildStartingState(catalog);
    const field = cornField(state);
    const crop = catalog.crops.crops.find((c) => c.id === 'corn');
    if (crop === undefined) throw new Error('missing corn');
    const rate = effectivePlantingSeedRate(crop);
    const seedUnits = Math.ceil(rate.quantity * field.acres);
    const base = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: { ...candidate.soil, temperatureC: 15 },
              fieldHistory: [],
            }
          : candidate,
      ),
      inventory: [
        ...state.inventory,
        {
          id: 'L-R05-SEED',
          productId: 'seed-corn',
          quantity: seedUnits * 2,
          unit: rate.unit,
          valueCents: 100_000,
        },
      ],
    };
    const tight = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              fieldHistory: [{ cropId: 'corn', yearIndex: 0 }],
            }
          : candidate,
      ),
    };
    const cleanResult = createPlantingWorkOrder(
      base,
      { fieldId: field.id, cropId: 'corn', seedUnits, frostOverride: true },
      { catalog, seed: 'r05' },
    );
    const tightResult = createPlantingWorkOrder(
      tight,
      { fieldId: field.id, cropId: 'corn', seedUnits, frostOverride: true },
      { catalog, seed: 'r05' },
    );
    expect(['OK', 'QUEUED']).toContain(cleanResult.code);
    expect(['OK', 'QUEUED']).toContain(tightResult.code);
    const cleanEffect = cleanResult.state.workOrders.at(-1)?.effectData as {
      seedQuality?: number;
    };
    const tightEffect = tightResult.state.workOrders.at(-1)?.effectData as {
      seedQuality?: number;
    };
    expect(tightEffect.seedQuality).toBeCloseTo(
      cleanEffect.seedQuality ?? 0,
      6,
    );
    expect(
      refinedRotationQualityFactor([{ cropId: 'corn', yearIndex: 0 }], 'corn'),
    ).toBeLessThan(1);
    expect(
      plantingRotationQuality(
        tight.fields[0] as FarmState['fields'][number],
        'corn',
        0,
      ),
    ).toBeLessThan(1);
  });
});

describe('R-06 repeat-cut zone history is deduped per crop-year', () => {
  test('a second cut in the same crop-year adds no rotation row', () => {
    const zone = {
      id: 'Z-1',
      acres: 20,
      priorCropHistory: [{ cropId: 'corn', yearIndex: 0, yieldPerAcre: 100 }],
    } as never;
    const repeated = appendZoneHistory(zone, 'corn', 0, 90);
    expect(
      (repeated as { priorCropHistory?: unknown[] }).priorCropHistory,
    ).toHaveLength(1);
    const nextYear = appendZoneHistory(zone, 'corn', 1, 95);
    expect(
      (nextYear as { priorCropHistory?: unknown[] }).priorCropHistory,
    ).toHaveLength(2);
  });
});

describe('R-07 observation rotation view names crop tools', () => {
  test('v6.rotation enablingTool is not the livestock paddock rotator', () => {
    const observation = buildObservation(buildStartingState(catalog));
    expect(observation.v6?.rotation.enablingTool).toBe('get_field_status');
    expect(observation.v6?.rotation.enablingTools).toContain('get_crop_guide');
    expect(observation.v6?.rotation.diversity).toHaveLength(
      buildStartingState(catalog).fields.length,
    );
    expect(observation.v6?.rotation.enablingTool).not.toBe('check_rotation');
  });
});

describe('R-08 crop plan variance attributes only the plan field-year', () => {
  test('another field and another year do not enter realized lot value', () => {
    const state = buildStartingState(catalog);
    const first = state.fields[0];
    if (first === undefined) throw new Error('need a field');
    const second = { ...first, id: 'F-002' };
    const twoFields: FarmState = { ...state, fields: [first, second] };
    const lot = (id: string, fieldId: string, year: number) => ({
      id,
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 1000,
      fieldId,
      harvestReport: { harvestYearIndex: year },
    });
    const withLots: FarmState = {
      ...twoFields,
      inventory: [
        ...twoFields.inventory,
        lot('L-1', first.id, 0) as never,
        lot('L-2', second.id, 0) as never,
        lot('L-3', first.id, 1) as never,
      ],
    };
    const plan = {
      id: 'CROPPLAN-0-1',
      fieldId: first.id,
      cropId: 'corn',
      yearIndex: 0,
      plannedAcres: 50,
      seedCostCentsPerAcre: 0,
      fertilizerCostCentsPerAcre: 0,
      chemicalCostCentsPerAcre: 0,
    };
    const variance = cropPlanLedgerVariance(plan, withLots);
    expect(variance.realizedLotValueCents).toBe(1000);
  });
});

describe('R-09 amend requires a prior plan', () => {
  test('amend true without a prior plan is refused; a later amend supersedes', () => {
    const state = buildStartingState(catalog);
    const field = cornField(state);
    const base = {
      fieldId: field.id,
      cropId: 'corn',
      plannedAcres: 50,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const firstAmend = recordCropPlan(
      state,
      { ...base, amend: true },
      state.clock,
    );
    expect(firstAmend.ok).toBe(false);
    const first = recordCropPlan(state, base, state.clock);
    if (!first.ok) throw new Error('first failed');
    const amended = recordCropPlan(
      first.state,
      { ...base, amend: true },
      state.clock,
    );
    if (!amended.ok) throw new Error('amend failed');
    expect(amended.plan.revision).toBe(1);
    expect(amended.plan.supersedes).toBe(first.plan.id);
  });
});

describe('R-10 crop guide publishes rotation intervals and host groups', () => {
  test('potato publishes interval 3 and host group; unknown crop fabricates none', async () => {
    const run = await createRun({ seed: 'v6-rotation-r10' });
    const session = createSession(run);
    const potato = await invokeTool(session, 'get_crop_guide', {
      crop: 'potato',
    });
    expect(potato.code).toBe('OK');
    const potatoData = potato.data as {
      rotationIntervalYears?: number;
      rotationHostGroup?: string | null;
      rotationIntervals?: Record<string, number>;
      rotationHostGroups?: Record<string, string>;
    };
    expect(potatoData.rotationIntervalYears).toBe(3);
    expect(potatoData.rotationHostGroup).toBe('solanaceae');
    expect(potatoData.rotationIntervals?.['potato']).toBe(3);

    const unknown = await invokeTool(session, 'get_crop_guide', {
      crop: 'not_a_crop',
    });
    const unknownData = unknown.data as {
      rotationIntervalYears?: number;
      rotationHostGroup?: string | null;
    };
    expect(unknownData.rotationIntervalYears).toBeUndefined();
    expect(unknownData.rotationHostGroup).toBeUndefined();
  });
});

describe('R-11 set_tillage_system guards pending till orders', () => {
  test('switching to no_till under a queued till is refused with the order id', async () => {
    const run = await createRun({ seed: 'v6-rotation-r11' });
    const session = createSession(run);
    const base = buildStartingState(catalog);
    const field = cornField(base);
    const till = createOperationWorkOrder(base, 'till', {
      fieldId: field.id,
    });
    expect(till.code).toBe('OK');
    const pendingId = till.state.workOrders.at(-1)?.id;
    expect(till.state.workOrders.at(-1)?.operation).toBe('till');
    session.run = { ...session.run, state: till.state };
    const refused = await invokeTool(session, 'set_tillage_system', {
      fieldId: field.id,
      tillageSystem: 'no_till',
    });
    expect(refused.code).toBe('TILLAGE_SYSTEM_CONFLICT');
    const data = refused.data as {
      workOrderId?: string;
      enablingTool?: string;
    };
    expect(data.workOrderId).toBe(pendingId);
    expect(data.enablingTool).toBe('cancel_work_order');

    const cleanSession = createSession(
      await createRun({ seed: 'v6-rotation-r11b' }),
    );
    cleanSession.run = {
      ...cleanSession.run,
      state: buildStartingState(catalog),
    };
    const cleanField = cornField(cleanSession.run.state);
    const accepted = await invokeTool(cleanSession, 'set_tillage_system', {
      fieldId: cleanField.id,
      tillageSystem: 'no_till',
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('R-12 pure seams are wired or verified', () => {
  test('plantZone verifies planter parity and rotationPenaltyForZone is live', () => {
    const stand = {
      targetPlantsPerAcre: 30000,
      planterDepthIn: 2,
      downForcePsi: 60,
    };
    expect(
      zoneStandPlanterParity({
        stand,
        expected: {
          targetPopulationPerAcre: 30000,
          planterDepthIn: 2,
          downForcePsi: 60,
        },
      }),
    ).toBe(true);
    expect(
      zoneStandPlanterParity({
        stand,
        expected: { targetPopulationPerAcre: 31000 },
      }),
    ).toBe(false);
    const state = buildStartingState(catalog);
    const field = cornField(state);
    const zone = (field.zones ?? [])[0];
    if (zone === undefined) throw new Error('need zone');
    const zones = [zone] as never;
    expect(() =>
      plantZone(zones, {
        fieldId: field.id,
        zoneId: zone.id,
        cropId: 'corn',
        day: 100,
        yearIndex: 0,
        zoneAcres: zone.acres,
        soilTempC: 15,
        catalogMaxYield: 200,
        targetPopulationPerAcre: 30000,
        planterDepthIn: 2,
        downForcePsi: 60,
      } as never),
    ).not.toThrow();
  });
});

describe('R-13 record_crop_plan schema and description parity', () => {
  test('schema admits camelCase identities and amend, description documents amend', () => {
    const schema = tool('record_crop_plan').inputSchema as {
      properties?: Record<string, unknown>;
    };
    expect(schema.properties?.['fieldId']).toBeDefined();
    expect(schema.properties?.['field_id']).toBeDefined();
    expect(schema.properties?.['cropId']).toBeDefined();
    expect(schema.properties?.['crop_id']).toBeDefined();
    expect(schema.properties?.['amend']).toBeDefined();
    expect(tool('record_crop_plan').description).toContain('amend:true');
  });
});

describe('R-14 latestCropPlan is crop-year scoped', () => {
  test('a prior-year plan does not shadow a current-year filing', () => {
    const state = buildStartingState(catalog);
    const field = cornField(state);
    const base = {
      fieldId: field.id,
      cropId: 'corn',
      plannedAcres: 50,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const year0 = recordCropPlan(state, base, state.clock);
    if (!year0.ok) throw new Error('year0 failed');
    const year1 = recordCropPlan(
      { ...year0.state, clock: { ...state.clock, yearIndex: 1 } },
      base,
      { ...state.clock, yearIndex: 1 },
    );
    if (!year1.ok) throw new Error('year1 failed');
    const atYear1 = { ...year1.state, clock: { ...state.clock, yearIndex: 1 } };
    expect(latestCropPlan(atYear1, field.id)?.yearIndex).toBe(1);
    expect(
      latestCropPlan(
        { ...year0.state, clock: { ...state.clock, yearIndex: 1 } },
        field.id,
      ),
    ).toBeUndefined();
  });
});
