/** Regressions for agent-readiness v6 finding group F102-02..F102-11. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { loadProductCatalog } from '../../src/farmbench/catalog/products.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../src/farmbench/engine/crop-zone-commit.ts';
import {
  plantZone,
  type ZonePlantInput,
  zoneStandPlanterParity,
} from '../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  buildObservationContext,
  buildObservationTail,
} from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceTransplantNight,
  raiseTransplants,
  TRANSPLANT_CROPS,
  transplantEstablishmentPreview,
  transplantWeatherFactor,
  useTransplantBatch,
} from '../../src/farmbench/engine/transplants.ts';
import { replantFieldWorkOrderAlias } from '../../src/farmbench/engine/water-operations.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const LETHAL_DAY = 276;

function makeBatchReady(session: ReturnType<typeof createSession>): string {
  const state = session.run.state;
  const store = state.extendedSystems?.transplants;
  const batch = store?.batches[0];
  if (store === undefined || batch === undefined) {
    throw new TypeError('missing raised batch');
  }
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...store,
          batches: [
            {
              ...batch,
              readyYearIndex: 0,
              readyDay: state.clock.day,
              readyThroughYearIndex: 0,
              readyThroughDay: state.clock.day + 10,
            },
          ],
        },
      },
    },
  };
  return batch.id;
}

async function raisedSession(cropId: 'pumpkin' | 'dry_bean', cells = 20000) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  await invokeTool(session, 'build_protected_structure', {
    fieldId: 'F-001',
    structureKind: 'greenhouse',
  });
  const raise = await invokeTool(session, 'raise_transplants', {
    fieldId: 'F-001',
    cropId,
    cells,
  });
  const batchId = makeBatchReady(session);
  return { session, batchId, raise };
}

function setBatchHealth(
  session: ReturnType<typeof createSession>,
  healthPct: number,
): void {
  const state = session.run.state;
  const store = state.extendedSystems?.transplants;
  if (store === undefined) throw new TypeError('missing store');
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...store,
          batches: store.batches.map((batch) => ({ ...batch, healthPct })),
        },
      },
    },
  };
}

describe('F102-02 transplant health and weather survival', () => {
  test('a zero-health batch is rejected before hand-off with an enabling tool', async () => {
    const { session, batchId } = await raisedSession('pumpkin', 100);
    setBatchHealth(session, 0);
    const used = useTransplantBatch(
      session.run.state,
      'F-001',
      batchId,
      session.run.state.clock,
      '1',
    );
    expect(used.ok).toBe(false);
    if (used.ok) throw new TypeError('expected rejection');
    expect(used.code).toBe('TRANSPLANT_UNHEALTHY');
    expect(used.enablingTool).toBe('manage_greenhouse action=climate');
  });

  test('a low-health batch is accepted with a reduced population factor', async () => {
    const { session, batchId } = await raisedSession('pumpkin', 100);
    setBatchHealth(session, 1);
    const used = useTransplantBatch(
      session.run.state,
      'F-001',
      batchId,
      session.run.state.clock,
      '1',
    );
    expect(used.ok).toBe(true);
    if (!used.ok) throw new TypeError('expected success');
    expect(used.state.fields[0]?.transplantHealthPct ?? 0).toBeLessThan(1);
    expect(used.state.fields[0]?.transplantBonusPct ?? 0).toBeGreaterThan(0);
  });

  test('a lethal night zeroes the weather factor and kills the batch', async () => {
    expect(transplantWeatherFactor('1', LETHAL_DAY, 0)).toBe(0);
    const { session, batchId } = await raisedSession('pumpkin', 100);
    const before = session.run.state;
    const killed = advanceTransplantNight(
      { ...before, clock: { ...before.clock, day: LETHAL_DAY } },
      { ...before.clock, day: LETHAL_DAY },
      '1',
    );
    const batch = killed.extendedSystems?.transplants?.batches.find(
      (entry) => entry.id === batchId,
    );
    expect(batch?.healthPct).toBe(0);
  });
});

describe('F102-03 zoned transplant completion', () => {
  test('zoned multi-zone field commits below the seed population floor and stays invariant-clean', async () => {
    const { session, batchId } = await raisedSession('dry_bean', 20000);
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
    });
    const planted = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(planted.code).toBe('OK');
    const state = session.run.state;
    const order = state.workOrders[0];
    if (order === undefined) throw new TypeError('missing order');
    const zones = state.fields[0]?.zones ?? [];
    expect(zones.length).toBeGreaterThan(1);
    let next = state;
    for (const zone of zones) {
      next = applyZoneDECommit(
        next,
        order,
        zone.id,
        next.clock,
        session.run.catalog.crops,
        '1',
      );
    }
    const committed = next.fields[0]?.zones ?? [];
    for (const zone of committed) {
      const factor = zone.cropStand?.populationFactor ?? 0;
      expect(factor).toBeGreaterThan(0);
      expect(factor).toBeLessThan(0.2);
    }
    expect(() => assertStateInvariants(next)).not.toThrow();
  });
});

describe('F102-04 zoned transplant bonus scaling', () => {
  test('a zoned transplant applies the fractional establishment bonus, not 1/100th', async () => {
    const { session, batchId } = await raisedSession('dry_bean', 20000);
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
    });
    const planted = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(planted.code).toBe('OK');
    const state = session.run.state;
    const order = state.workOrders[0];
    if (order === undefined) throw new TypeError('missing order');
    const zoneId = state.fields[0]?.zones?.[0]?.id;
    if (zoneId === undefined) throw new TypeError('missing zone');
    const after = applyZoneDECommit(
      state,
      order,
      zoneId,
      state.clock,
      session.run.catalog.crops,
      '1',
    );
    const zone = after.fields[0]?.zones?.find((row) => row.id === zoneId);
    const effectData = order.effectData as Record<string, unknown>;
    const baseQuality = effectData['seedQuality'] as number;
    const bonus = effectData['transplantBonusPct'] as number;
    expect(bonus).toBeGreaterThan(0);
    expect(zone?.cropStand?.seedQuality ?? 0).toBeCloseTo(
      Math.min(1, baseQuality * (1 + bonus)),
      4,
    );
  });
});

describe('F102-05 queued hand-off consumption', () => {
  test('a consumed batch cannot be planted a second time', async () => {
    const { session, batchId } = await raisedSession('dry_bean', 20000);
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        machinery: {
          ...state.machinery,
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === 'row_crop_tractor_150' ||
            machine.machineId === 'utility_tractor_75'
              ? { ...machine, outOfService: true }
              : machine,
          ),
        },
      },
    };
    const plant = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(plant.code).toBe('PLANTING_NOT_BOUND');
    const reuse = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(reuse.code).toBe('NOT_FOUND');
  });
});

describe('F102-06 plug economics', () => {
  const seedCostPerAcreCents: Record<string, number> = {
    pumpkin: 1.5 * 4200,
    dry_bean: 105_000,
    potato: 2_200 * 28,
    sugar_beet: 55_000,
    cut_flowers: 45_000 * 8,
    sunflower_flowers: 18_000 * 12,
  };
  const grossPerAcreCents: Record<string, number> = {
    pumpkin: 25_000 * 4,
    dry_bean: 2_000 * 35,
    potato: 550 * 1_200,
    sugar_beet: 35 * 4_800,
    cut_flowers: 12_000 * 650,
    sunflower_flowers: 5_400 * 900,
  };

  test('every published crop covers its plug cost with saved seed plus the net bonus', () => {
    for (const [cropId, profile] of Object.entries(TRANSPLANT_CROPS)) {
      const plugCostPerAcre = profile.plantsPerAcre * profile.costPerCellCents;
      const bonusNet =
        (grossPerAcreCents[cropId] ?? 0) * profile.establishmentBonusPct * 0.8;
      expect(plugCostPerAcre).toBeLessThan(
        (seedCostPerAcreCents[cropId] ?? 0) + bonusNet,
      );
    }
  });

  test('a catalog plug SKU exists at the engine per-cell cost for every crop', async () => {
    const products = await loadProductCatalog();
    for (const [cropId, profile] of Object.entries(TRANSPLANT_CROPS)) {
      const plug = products.products.find(
        (product) => product.id === `plug-${cropId}`,
      );
      expect(plug?.base_price.unit).toBe('cell');
      expect(plug?.base_price.amount_cents).toBe(profile.costPerCellCents);
    }
  });
});

describe('F102-07 zone planter parity', () => {
  test('mismatched depth is rejected while matching planter settings pass', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new TypeError('missing zone');
    const input: ZonePlantInput = {
      fieldId: field.id,
      zoneId: zone.id,
      cropId: 'corn',
      day: 1,
      yearIndex: 0,
      zoneAcres: zone.acres,
      soilTempC: field.soil.temperatureC,
      catalogMaxYield: 200,
      referencePriceCentsPerUnit: 500,
      yieldUnit: 'bu',
      kind: 'annual',
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
      expectedCutsPerYear: 1,
      planterDepthIn: 2,
      downForcePsi: 30,
    } as ZonePlantInput;
    const planted = plantZone(field.zones ?? [], input);
    if ('error' in planted) throw new TypeError(planted.detail);
    const stand = planted.find((row) => row.id === zone.id)?.cropStand;
    expect(stand).toBeDefined();
    if (stand === undefined) throw new TypeError('missing stand');
    expect(
      zoneStandPlanterParity({
        stand,
        expected: { planterDepthIn: 2, downForcePsi: 30 },
      }),
    ).toBe(true);
    expect(
      zoneStandPlanterParity({ stand, expected: { planterDepthIn: 3 } }),
    ).toBe(false);
  });
});

describe('F102-08 replant authority', () => {
  test('replants a replantRecommended stand and refuses an occupied stand', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const cropStand = {
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 1,
      plantingYear: 0,
      stage: 'planted',
      replantRecommended: true,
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
    const withStand: FarmState = {
      ...state,
      fields: [{ ...field, cropStand }],
      inventory: [
        ...state.inventory,
        {
          id: 'seed-replant-0-1-corn',
          productId: 'seed-corn',
          quantity: 100,
          unit: 'kg',
          valueCents: 2_200,
          seedLot: { lotKey: 'seed-replant-0-1-corn' },
        },
      ],
    };
    const replanted = replantFieldWorkOrderAlias(
      withStand,
      field.id,
      withStand.clock,
    );
    expect(replanted.ok).toBe(true);
    expect(replanted.state.fields[0]?.cropStand?.stage).toBe('planted');
    expect(
      replanted.state.fields[0]?.cropStand?.replantRecommended ?? false,
    ).toBe(false);
    const occupied: FarmState = {
      ...withStand,
      fields: [
        {
          ...field,
          cropStand: { ...cropStand, replantRecommended: false },
        },
      ],
    };
    const refused = replantFieldWorkOrderAlias(
      occupied,
      field.id,
      occupied.clock,
    );
    expect(refused.ok).toBe(false);
    expect(refused.ok ? undefined : refused.code).toBe('NO_FAILED_STAND');
  });
});

describe('F102-09 transplant alerts in the top-level feed', () => {
  test('a ready batch appears in observation alerts with plant_transplants and no duplicate', async () => {
    const { session } = await raisedSession('pumpkin', 100);
    const state = session.run.state;
    const options = { seed: '1', catalog };
    const tail = buildObservationTail(
      state,
      options,
      buildObservationContext(state, options),
    );
    const rows = tail.allAlerts.filter((alert) =>
      alert.id.startsWith('transplant:'),
    );
    expect(rows.length).toBe(1);
    expect(rows[0]?.enablingTool).toBe('plant_transplants');
    const ids = tail.allAlerts.map((alert) => alert.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('F102-10 transplant tool schemas', () => {
  test('raise_transplants requires field, crop and cells before the handler runs', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    const missing = await invokeTool(session, 'raise_transplants', {
      fieldId: 'F-001',
      cells: 10,
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    const aliased = await invokeTool(session, 'raise_transplants', {
      field_id: 'F-001',
      crop: 'pumpkin',
      cells: 10,
    });
    expect(aliased.code).toBe('OK');
  });

  test('plant_transplants requires fieldId and batchId before the handler runs', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'plant_transplants', {
      batchId: 'TRANS-0-1',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
  });
});

describe('F102-11 weather factor parity', () => {
  test('transplantWeatherFactor equals the establishment preview for every day sampled', () => {
    for (const day of [1, 15, 32, 120, 276]) {
      expect(transplantWeatherFactor('1', day, 0)).toBe(
        transplantEstablishmentPreview({}, '1', day, 0).weatherFactor,
      );
    }
  });
});

describe('F102-03 whole-field parity across crop profiles', () => {
  test('raising a batch reports the reconciled per-cell cost', async () => {
    const { session, raise } = await raisedSession('pumpkin', 100);
    expect((raise.data as Record<string, unknown>)['costCents']).toBe(
      100 * TRANSPLANT_CROPS.pumpkin.costPerCellCents,
    );
    expect(session.run.state.fields[0]?.id).toBe('F-001');
  });
});

void applyCropWorkOrderCompletion;
void raiseTransplants;
