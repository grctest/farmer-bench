import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../src/farmbench/engine/crop-completion.ts';
import {
  recomputeSupportedDeductionCeilingAtNight,
  supportedDeductionCeilingCents,
} from '../src/farmbench/engine/crop-plan.ts';
import {
  rotationAcceptance,
  type StrictPolicy,
} from '../src/farmbench/engine/field-history.ts';
import { seedOrderRefugeCheck } from '../src/farmbench/engine/input-market.ts';
import { planOperation } from '../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { runScheduler } from '../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../src/farmbench/engine/scheduler/work-orders.ts';
import {
  scoreSprayTicketInstruction,
  sprayTicketCompleteness,
} from '../src/farmbench/engine/spray-ticket-terms.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  recordWildlifeObservation,
  wildlifeFieldFactor,
} from '../src/farmbench/engine/wildlife.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../src/farmbench/tools/registry-work-order-planting.ts';
import { createSprayWorkOrder } from '../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-root#Top-level tests#strict-policy-gates]]
const catalog = await loadCatalogBundle();
const SEED = 'strict-policy-gates';

function stocked(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-STRICT-HERB',
        productId: 'herbicide-broadleaf',
        quantity: 1_000,
        unit: 'L',
        valueCents: 50_000,
      },
    ],
  };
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
                id: 'SC-STRICT-STAND',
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

function sprayArgs(fieldId: string, extra: Record<string, unknown> = {}) {
  return {
    fieldId,
    productId: 'herbicide-broadleaf',
    rateLPerAcre: 1,
    ...extra,
  };
}

describe('opt-in rotation policy', () => {
  test('advisory scoring is unchanged; strict rejects with an enabling hint', () => {
    const history = [
      { cropId: 'corn', yearIndex: 1 },
      { cropId: 'corn', yearIndex: 2 },
    ];
    const advisory = rotationAcceptance({
      history,
      cropId: 'corn',
      currentYearIndex: 3,
    });
    expect(advisory.accepted).toBe(true);
    expect(advisory.code).toBeUndefined();
    expect(advisory.reasons.length).toBeGreaterThan(0);
    const policy: StrictPolicy = 'strict';
    const strict = rotationAcceptance({
      history,
      cropId: 'corn',
      currentYearIndex: 3,
      policy,
    });
    expect(strict).toMatchObject({
      accepted: false,
      rejected: true,
      code: 'ROTATION_REJECTED',
      enablingTool: 'plant_field',
    });
    expect(strict.advice).toContain('corn');
  });

  test('planting refuses a tight rotation under opt-in without mutating state', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const crop = catalog.crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (crop === undefined) throw new Error('missing corn');
    const planted: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              fieldHistory: [
                { cropId: 'corn', yearIndex: base.clock.yearIndex },
              ],
            }
          : candidate,
      ),
    };
    const seedUnits = Math.ceil(
      effectivePlantingSeedRate(crop).quantity * field.acres,
    );
    const seeded: FarmState = {
      ...planted,
      inventory: [
        ...planted.inventory,
        {
          id: 'L-STRICT-SEED',
          productId: 'seed-corn',
          quantity: seedUnits,
          unit: effectivePlantingSeedRate(crop).unit,
          valueCents: 100_000,
        },
      ],
    };
    const args = {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits,
      frostOverride: true,
    };
    const advisory = createPlantingWorkOrder(seeded, args, {
      catalog,
      seed: SEED,
    });
    expect(['OK', 'QUEUED']).toContain(advisory.code);
    const strict = createPlantingWorkOrder(
      seeded,
      { ...args, rotationPolicy: 'strict' },
      { catalog, seed: SEED },
    );
    expect(strict.code).toBe('ROTATION_REJECTED');
    expect((strict.data as Record<string, unknown>)['enablingTool']).toBe(
      'plant_field',
    );
    expect(strict.state).toBe(seeded);
  });
});

describe('opt-in ticket policy', () => {
  test('advisory score unchanged; strict incomplete ticket carries a hint', () => {
    const advisory = scoreSprayTicketInstruction({
      fieldId: 'F-001',
      effectData: undefined,
    });
    expect(advisory.code).toBeUndefined();
    const strict = scoreSprayTicketInstruction({
      fieldId: 'F-001',
      effectData: undefined,
      policy: 'strict',
    });
    expect(strict).toMatchObject({
      code: 'INCOMPLETE_TICKET',
      complete: false,
      enablingTool: 'spray_field',
    });
    expect(strict.missing?.length).toBe(
      sprayTicketCompleteness(undefined).total,
    );
  });

  test('blank spray tickets fail closed only under strict policy', () => {
    const state = stocked(withStand(buildStartingState(catalog)));
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const advisory = createSprayWorkOrder(state, sprayArgs(field.id), {
      catalog,
      seed: SEED,
    });
    expect(['OK', 'QUEUED']).toContain(advisory.code);
    const strict = createSprayWorkOrder(
      state,
      sprayArgs(field.id, { ticketPolicy: 'strict' }),
      { catalog, seed: SEED },
    );
    expect(strict.code).toBe('INCOMPLETE_TICKET');
    expect(strict.state).toBe(state);
    const data = strict.data as Record<string, unknown>;
    expect(data['enablingTool']).toBe('spray_field');
    expect((data['missing'] as readonly string[]).length).toBeGreaterThan(0);
    const complete = createSprayWorkOrder(
      state,
      sprayArgs(field.id, {
        ticketPolicy: 'strict',
        mapRef: 'MAP-1',
        bufferM: 10,
        stopRule: { windKphMax: 20, rainRisk: 2 },
        rateCardId: 'RC-1',
        distanceToSensitiveM: 100,
        readBack: { confirmed: true },
      }),
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(complete.code);
  });
});

describe('opt-in stop-rule re-evaluation', () => {
  test('a breached cutoff pauses an active strict spray order', () => {
    const state = stocked(buildStartingState(catalog));
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const template = state.machinery.machines[7];
    if (template === undefined) throw new Error('missing machine template');
    const machine = {
      ...template,
      machineId: 'SPRAYER-SELF',
      equipmentId: 'sprayer_self_propelled',
    } as unknown as FarmState['machinery']['machines'][number];
    const withSprayer: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [...state.machinery.machines, machine],
      },
    };
    const order = createWorkOrder({
      id: 'WO-STRICT-SPRAY',
      operation: 'spray',
      fieldId: field.id,
      acres: field.acres,
      plan: planOperation(
        {
          acres: field.acres,
          widthM: field.widthM,
          lengthM: field.lengthM,
        },
        { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
      ),
      createdTick: 0,
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        stopRule: { windKphMax: 0, rainRisk: 0 },
      },
    });
    const active: WorkOrderState = {
      ...order,
      status: 'active',
      machineId: machine.machineId,
      operatorId: 'W-owner',
      strictTicketPolicy: true,
    };
    const result = runScheduler(
      { ...withSprayer, workOrders: [active] },
      4,
      state.clock,
      undefined,
      catalog.crops,
      SEED,
      catalog.equipment,
    );
    const paused = result.state.workOrders[0];
    expect(paused?.status).toBe('paused_weather');
    expect(paused?.pausedReason).toBe('STOP_RULE_BREACHED');
    expect(
      result.effects.some(
        (effect) => 'code' in effect && effect.code === 'STOP_RULE_BREACHED',
      ),
    ).toBe(true);
  });
});

describe('opt-in wildlife damage gate', () => {
  test('observation-only fields stay neutral under strict damage gate', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const observed = recordWildlifeObservation(
      base,
      field.id,
      { deer: 0.9 },
      base.clock,
      'strict',
    );
    expect(observed.ok).toBe(true);
    const seam = {
      ...field,
      cropStand: {
        cropId: 'corn',
        plantingYear: 0,
        plantingDay: 1,
        stage: 'vegetative',
        gddAccrued: 100,
        gddTarget: 1200,
        baseTempC: 10,
      },
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-0-150-1',
            yearIndex: 0,
            day: 150,
            values: { deer: 0.9 },
          },
        ],
      },
    } as unknown as FarmState['fields'][number];
    let damagingDay: number | undefined;
    for (let day = 90; day <= 250; day += 1) {
      const clockAt = { ...base.clock, day };
      if (wildlifeFieldFactor(seam, clockAt, SEED) < 1) {
        damagingDay = day;
        break;
      }
    }
    expect(damagingDay).toBeDefined();
    const clockAt = { ...base.clock, day: damagingDay as number };
    const strictSeam = {
      ...seam,
      wildlife: { ...seam.wildlife, strictDamageGate: true },
    } as FarmState['fields'][number];
    expect(wildlifeFieldFactor(strictSeam, clockAt, SEED)).toBe(1);
    expect(wildlifeFieldFactor(seam, clockAt, SEED, 'strict')).toBe(1);
  });
});

describe('opt-in refuge gate', () => {
  test('advisory attestation unchanged; strict evaluates the current attestation', () => {
    const advisory = seedOrderRefugeCheck({
      refugeAcres: 5,
      totalAcres: 100,
    });
    expect(advisory).toEqual({ checked: true, compliant: false });
    const state = buildStartingState(catalog);
    const withContract: FarmState = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: {
                ...(field.cropStand ?? {}),
                cropId: 'soybean',
                stage: 'planted',
              } as never,
            }
          : field,
      ),
      inventory: [
        ...state.inventory,
        {
          id: 'L-STRICT-SEED',
          productId: 'seed-corn',
          quantity: 10,
          unit: 'seeds',
          valueCents: 100,
          specialtyIdentity: {
            refugeAcres: 5,
            refugeTotalAcres: 100,
          },
        },
      ] as FarmState['inventory'],
      extendedSystems: {
        ...state.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SC-STRICT',
              programmeId: 'ip_corn',
              status: 'signed',
              signedYearIndex: state.clock.yearIndex,
              signedDay: state.clock.day,
              deliverySlot: null,
              priceBasis: null,
              documents: ['refuge_record'],
              settledLotIds: [],
            },
          ],
        },
      },
    } as FarmState;
    const strict = seedOrderRefugeCheck({
      policy: 'strict',
      state: withContract,
      productId: 'seed-corn',
      refugeAcres: 30,
      totalAcres: 100,
    });
    expect(strict).toMatchObject({
      checked: true,
      compliant: true,
      code: 'OK',
      enablingTool: 'order_input',
      requiredRefugePct: 0.2,
    });
    const persistedFallback = seedOrderRefugeCheck({
      policy: 'strict',
      state: withContract,
      productId: 'seed-corn',
    });
    expect(persistedFallback).toMatchObject({
      checked: true,
      compliant: false,
      code: 'REFUGE_SHORTFALL',
    });
  });
});

describe('tax authority', () => {
  test('Night recomputes the ceiling; caller penalty figures are ignored', () => {
    const base = buildStartingState(catalog);
    const night: FarmState = {
      ...base,
      clock: { ...base.clock, day: 300, phase: 'night' },
    };
    const recomputed = recomputeSupportedDeductionCeilingAtNight(night);
    const expected = supportedDeductionCeilingCents(night);
    expect(recomputed.extendedSystems?.supportedDeductionCeiling).toEqual({
      yearIndex: night.clock.yearIndex,
      cents: expected,
    });
    expect(recomputeSupportedDeductionCeilingAtNight(base)).toBe(base);
    const tool = findTool('file_tax_return');
    if (tool === undefined) throw new Error('missing file_tax_return');
    const filed = tool.invoke(
      recomputed,
      {
        deductionsCents: 9_000_000,
        dailyPenaltyCents: 999_999,
        capCents: 999_999,
      },
      { catalog, seed: SEED },
    );
    const data = filed.data as Record<string, unknown>;
    expect(data['supportedDeductionsCents']).toBe(expected);
    expect(data['ignoredArgs']).toContain('dailyPenaltyCents');
    expect(data['ignoredArgs']).toContain('capCents');
  });
});
