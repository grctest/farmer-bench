/** Regression coverage for the v6 sprayer-hygiene-farmer findings (SH-01..SH-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { sprayEfficacyForField } from '../../src/farmbench/engine/agronomy-spray-efficacy.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { lotConsumptionBlock } from '../../src/farmbench/engine/food-safety.ts';
import { collateralOutletLotDecision } from '../../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import {
  cleanSprayer,
  containBoomSpill,
  contaminationFactor,
  hygieneFor,
  inventoryPesticide,
  lotSprayResidueRefusal,
  notifyPollinators,
  pollinatorNoticeActive,
  recordBoomSpill,
  registerSprayer,
  sprayEfficacyMultiplier,
  sprayerHygieneAlerts,
  storageEfficacyFactor,
} from '../../src/farmbench/engine/sprayer-hygiene.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';
import { createSprayWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const SPRAYER = 'sprayer_pull_60ft';
const TRACTOR = 'row_crop_tractor_150';
const PRODUCT = 'herbicide-broadleaf';
const OTHER_PRODUCT = 'insecticide-generic';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withStand(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            cropStand: {
              ...createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                upperTempC: 30,
                gddTarget: 1_000,
                plantingDay: 100,
                plantingYear: state.clock.yearIndex,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 100,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
              stage: 'vegetative' as const,
            },
            scoutingHistory: [
              {
                id: 'SC-SH-STAND',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                focus: 'weed' as const,
                pressure: 0.5,
                uncertainty: 0.1,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.2,
                  currentPressure: 0.5,
                  profileId: 'scouting:weed',
                },
              },
            ],
          }
        : candidate,
    ),
  };
}

function withApiary(state: FarmState, id = 'APIARY-1'): FarmState {
  return {
    ...state,
    apiary: [
      {
        colony: {
          id,
          population: 20_000,
          healthPct: 80,
          honeyKg: 0,
          miteLevel: 0.1,
        },
        valueCents: 25_000,
      },
    ],
  } as FarmState;
}

function withLots(
  state: FarmState,
  productId: string,
  quantity = 100,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-HERB',
        productId,
        quantity,
        unit: 'L',
        valueCents: 1000,
      },
    ],
  };
}

function withSprayInventory(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-HERB',
        productId: PRODUCT,
        quantity: 1000,
        unit: 'L',
        valueCents: 1000,
      },
      {
        id: 'L-INS',
        productId: OTHER_PRODUCT,
        quantity: 1000,
        unit: 'L',
        valueCents: 1000,
      },
    ],
  };
}

function registered(state: FarmState): FarmState {
  const result = registerSprayer(state, SPRAYER, state.clock);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

// @lat: [[compliance-trade#Sprayer hygiene and changeover]]
describe('SH-01 pollinator notice identity', () => {
  test('unknown and empty apiary ids are refused', () => {
    const state = withApiary(baseState());
    const fieldId = state.fields[0]?.id ?? 'F-001';
    expect(
      notifyPollinators(state, fieldId, 'NO-SUCH', state.clock),
    ).toMatchObject({ ok: false, code: 'UNKNOWN_APIARY' });
    expect(notifyPollinators(state, fieldId, '', state.clock)).toMatchObject({
      ok: false,
      code: 'UNKNOWN_APIARY',
    });
  });

  test('a notice for a departed apiary stops counting as coverage', () => {
    const state = withApiary(baseState());
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const notified = notifyPollinators(state, fieldId, 'APIARY-1', state.clock);
    expect(notified.ok).toBe(true);
    if (!notified.ok) return;
    expect(pollinatorNoticeActive(notified.state, fieldId, state.clock)).toBe(
      true,
    );
    const departed = { ...notified.state, apiary: [] } as FarmState;
    expect(pollinatorNoticeActive(departed, fieldId, state.clock)).toBe(false);
  });
});

describe('SH-02 storage is linked to a purchased lot', () => {
  test('storage refuses a missing, unknown, mismatched or over-drawn lot', () => {
    const state = withLots(withApiary(baseState()), PRODUCT);
    const reg = registered(state);
    expect(inventoryPesticide(reg, PRODUCT, 10, 30, state.clock)).toMatchObject(
      { ok: false, code: 'VALIDATION_ERROR' },
    );
    expect(
      inventoryPesticide(reg, PRODUCT, 10, 30, state.clock, undefined, 'L-NO'),
    ).toMatchObject({ ok: false, code: 'UNKNOWN_LOT' });
    expect(
      inventoryPesticide(
        reg,
        OTHER_PRODUCT,
        10,
        30,
        state.clock,
        undefined,
        'L-HERB',
      ),
    ).toMatchObject({ ok: false, code: 'VALIDATION_ERROR' });
    expect(
      inventoryPesticide(
        reg,
        PRODUCT,
        200,
        30,
        state.clock,
        undefined,
        'L-HERB',
      ),
    ).toMatchObject({ ok: false, code: 'VALIDATION_ERROR' });
  });

  test('a consumed lot stops penalising fresh stock', () => {
    const state = withLots(withApiary(baseState()), PRODUCT);
    const reg = registered(state);
    const stored = inventoryPesticide(
      reg,
      PRODUCT,
      100,
      1,
      state.clock,
      undefined,
      'L-HERB',
    );
    expect(stored.ok).toBe(true);
    if (!stored.ok) return;
    const later = { ...stored.state.clock, day: 200 };
    expect(storageEfficacyFactor(stored.state, PRODUCT, later)).toBeLessThan(1);
    const consumed = {
      ...stored.state,
      inventory: stored.state.inventory.filter((lot) => lot.id !== 'L-HERB'),
    };
    expect(storageEfficacyFactor(consumed, PRODUCT, later)).toBe(1);
    expect(
      inventoryPesticide(
        stored.state,
        PRODUCT,
        100,
        1,
        state.clock,
        undefined,
        'L-HERB',
      ),
    ).toMatchObject({ ok: false, code: 'ALREADY_CONTAINED' });
  });
});

describe('SH-03 / SH-10 changeover gate cannot be bypassed', () => {
  test('omitting the sprayer still refuses on the bound dirty machine', () => {
    const state = withSprayInventory(withApiary(registered(withStand(baseState()))));
    const dirty: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(state)!,
          machines: [
            {
              ...hygieneFor(state)!.machines[0]!,
              residueProductId: PRODUCT,
              residueMode: 'broadleaf',
            },
          ],
        },
      },
    };
    const fieldId = dirty.fields[0]?.id ?? 'F-001';
    const result = createSprayWorkOrder(
      dirty,
      {
        fieldId,
        productId: OTHER_PRODUCT,
        rateLPerAcre: 0.5,
      },
      { catalog, seed: 'sh03-bypass' },
    );
    expect(result.code).toBe('UNCLEANED_CHANGEOVER');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_sprayer clean',
    );
  });

  test('a tractor-only booking is refused because no sprayer is bound', () => {
    const state = registered(withSprayInventory(withStand(baseState())));
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const result = createSprayWorkOrder(
      state,
      {
        fieldId,
        productId: PRODUCT,
        rateLPerAcre: 0.5,
        machineId: TRACTOR,
        operatorId: 'W-owner',
      },
      { catalog, seed: 'sh03-tractor' },
    );
    expect(result.code).toBe('SPRAYER_REQUIRED');
  });
});

describe('SH-04 severe residue refuses every outlet', () => {
  test('a contaminated field lot refuses consumption and collateral', () => {
    const state = registered(withLots(withApiary(baseState()), PRODUCT));
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const contaminated: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(state)!,
          contaminationByField: { [fieldId]: 0.2 },
          contaminationByMachine: { [SPRAYER]: { [fieldId]: 0.2 } },
        },
      },
    };
    const lot = {
      id: 'L-CONTAMINATED',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 1000,
      fieldId,
      grade: 'grade_a',
      traceability: { complete: true },
    } as unknown as FarmState['inventory'][number];
    const block = lotConsumptionBlock(lot, contaminated.clock, {
      state: contaminated,
      requireTraceability: false,
    });
    expect(block?.code).toBe('RESIDUE_REFUSAL');
    expect(block?.enablingTool).toBe('manage_sprayer clean');
    expect(lotSprayResidueRefusal(contaminated, lot)?.code).toBe(
      'RESIDUE_REFUSAL',
    );
    const collateral = collateralOutletLotDecision(lot, contaminated);
    expect(collateral.allowed).toBe(false);
    expect(collateral.disposal?.enablingTool).toBe('manage_sprayer clean');
    const cleaned = cleanSprayer(contaminated, SPRAYER, contaminated.clock);
    expect(cleaned.ok).toBe(true);
    if (!cleaned.ok) return;
    expect(
      lotConsumptionBlock(lot, cleaned.state.clock, {
        state: cleaned.state,
        requireTraceability: false,
      }),
    ).toBeNull();
  });
});

describe('SH-05 production efficacy is per-machine', () => {
  test('a clean machine does not inherit another machine contamination', () => {
    const state = registered(baseState());
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const twoMachines: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(state)!,
          machines: [
            ...hygieneFor(state)!.machines,
            { machineId: 'sprayer-2' },
          ],
          contaminationByField: { [fieldId]: 0.15 },
          contaminationByMachine: {
            [SPRAYER]: { [fieldId]: 0.15 },
            'sprayer-2': {},
          },
        },
      },
    };
    expect(contaminationFactor(twoMachines, fieldId, SPRAYER)).toBe(0.15);
    expect(contaminationFactor(twoMachines, fieldId, 'sprayer-2')).toBe(0);
    expect(
      sprayEfficacyMultiplier(
        twoMachines,
        PRODUCT,
        fieldId,
        twoMachines.clock,
        'sprayer-2',
      ),
    ).toBe(1);
  });

  test('sprayEfficacyForField reads the applying machine from the last order', () => {
    const state = registered(baseState());
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const withContamination: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(state)!,
          contaminationByField: { [fieldId]: 0.15 },
          contaminationByMachine: { [SPRAYER]: { [fieldId]: 0.15 } },
        },
      },
      workOrders: [
        ...state.workOrders,
        {
          id: 'WO-SPRAY-REF',
          fieldId,
          operation: 'spray',
          status: 'complete',
          acres: 10,
          progressPct: 100,
          startedTick: 1,
          lastProgressTick: 1,
          machineId: TRACTOR,
          configuredAttachmentId: SPRAYER,
          operatorId: 'W-owner',
          effectData: {
            kind: 'spray_field',
            productId: PRODUCT,
            rateLPerAcre: 1,
            sprayerMachineId: SPRAYER,
          },
        } as unknown as FarmState['workOrders'][number],
      ],
    };
    expect(
      sprayEfficacyForField(withContamination, fieldId, state.clock),
    ).toBeCloseTo(0.85, 3);
  });
});

describe('SH-06 rejected booking does not leak label violations', () => {
  test('a downstream lease refusal leaves the violation list untouched', () => {
    const state = registered(
      withLots(withApiary(withStand(baseState())), PRODUCT, 100_000),
    );
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const released: FarmState = {
      ...state,
      leases: {
        agreements: [
          {
            leaseId: 'L-LEASE-BLOCK',
            parcelId: field.parcelId,
            acres: field.acres,
            annualRentCents: 1000,
            installments: [1, 2],
            noticeDay: 1,
            renewalDay: 1,
            terminated: true,
          },
        ],
      },
    } as unknown as FarmState;
    const before =
      released.extendedSystems?.compliance?.violations?.length ?? 0;
    const result = createSprayWorkOrder(
      released,
      {
        fieldId: field.id,
        productId: PRODUCT,
        rateLPerAc: 100,
        machineId: SPRAYER,
        operatorId: 'W-owner',
      },
      { catalog, seed: 'sh06-rollback', capacityResources: undefined },
    );
    expect(result.code).toBe('LEASE_TERMINATED');
    const after =
      result.state.extendedSystems?.compliance?.violations?.length ?? 0;
    expect(after).toBe(before);
  });
});

describe('SH-08 boom spill seam is live', () => {
  test('a spill raises an actionable alert and contain_spill clears it', async () => {
    const state = registered(withApiary(baseState()));
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const spilled = recordBoomSpill(state, SPRAYER, fieldId, state.clock);
    const alerts = sprayerHygieneAlerts(spilled);
    const alert = alerts.find((entry) => entry.id.includes('boomspill'));
    expect(alert?.enablingTool).toBe('manage_sprayer contain_spill');
    const contained = containBoomSpill(spilled, SPRAYER, fieldId, state.clock);
    expect(
      sprayerHygieneAlerts(contained).some((entry) =>
        entry.id.includes('boomspill'),
      ),
    ).toBe(false);

    const run = await createRun({ seed: 'sh08-tool' });
    const session = createSession({ ...run, state: spilled });
    const missing = await invokeTool(session, 'manage_sprayer', {
      action: 'contain_spill',
      machineId: SPRAYER,
      fieldId: 'NO-FIELD',
    });
    expect(missing.code).toBe('NOT_FOUND');
    const ok = await invokeTool(session, 'manage_sprayer', {
      action: 'contain_spill',
      machineId: SPRAYER,
      fieldId,
    });
    expect(ok.code).toBe('OK');
    expect(hygieneFor(session.run.state)?.boomSpills?.[0]?.contained).toBe(
      true,
    );
  });
});

describe('SH-09 status discloses notice coverage and storage quantity', () => {
  test('status publishes notice window and storage quantity/year', async () => {
    const run = await createRun({ seed: 'sh09-status' });
    const fieldId = run.state.fields[0]?.id ?? 'F-001';
    const stocked: FarmState = {
      ...withLots(withApiary(run.state), PRODUCT),
      extendedSystems: run.state.extendedSystems,
    };
    const withHygiene = registered(stocked);
    const session = createSession({ ...run, state: withHygiene });
    const notify = await invokeTool(session, 'manage_sprayer', {
      action: 'notify',
      fieldId,
      apiaryId: 'APIARY-1',
    });
    expect(notify.code).toBe('OK');
    const inv = await invokeTool(session, 'manage_sprayer', {
      action: 'inventory',
      productId: PRODUCT,
      quantityL: 10,
      shelfLifeDays: 30,
      lotId: 'L-HERB',
    });
    expect(inv.code).toBe('OK');
    const status = await invokeTool(session, 'manage_sprayer', {
      action: 'status',
    });
    const data = status.data as {
      notices: readonly {
        id: string;
        apiaryId: string;
        validUntilDay: number;
      }[];
      storage: readonly {
        quantityL: number;
        expiryYearIndex: number;
      }[];
    };
    expect(data.notices[0]?.apiaryId).toBe('APIARY-1');
    expect(data.notices[0]?.validUntilDay).toBeGreaterThan(0);
    expect(data.storage[0]?.quantityL).toBe(10);
    expect(data.storage[0]?.expiryYearIndex).toBeGreaterThanOrEqual(0);
  });
});

describe('SH-11 provider schema admits verb and types legal', () => {
  test('manage_sprayer schema includes verb and a boolean legal', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_sprayer',
    );
    expect(schema).toBeDefined();
    const properties = schema?.inputSchema['properties'] as
      | Record<string, { readonly type?: string }>
      | undefined;
    expect(properties?.['verb']).toBeDefined();
    expect(properties?.['legal']?.type).toBe('boolean');
  });
});

describe('SH-12 hygiene invariant bounds', () => {
  test('invariants reject duplicate notice ids and per-machine out-of-range', () => {
    const state = registered(baseState());
    const hygiene = hygieneFor(state)!;
    const duplicate = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygiene,
          notices: [
            {
              id: 'POLL-0-1-F-001-0',
              fieldId: 'F-001',
              apiaryId: 'APIARY-1',
              yearIndex: 0,
              day: 1,
            },
            {
              id: 'POLL-0-1-F-001-0',
              fieldId: 'F-001',
              apiaryId: 'APIARY-1',
              yearIndex: 0,
              day: 1,
            },
          ],
        },
      },
    } as FarmState;
    expect(() => assertStateInvariants(duplicate)).toThrow();
    const badMachine = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygiene,
          contaminationByMachine: { [SPRAYER]: { 'F-001': 0.9 } },
        },
      },
    } as FarmState;
    expect(() => assertStateInvariants(badMachine)).toThrow();
  });
});

describe('SH-13 duplicate registration has its own code', () => {
  test('register twice reports ALREADY_REGISTERED', () => {
    const once = registered(baseState());
    expect(registerSprayer(once, SPRAYER, once.clock)).toMatchObject({
      ok: false,
      code: 'ALREADY_REGISTERED',
    });
  });
});
