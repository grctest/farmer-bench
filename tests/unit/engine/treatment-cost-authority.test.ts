/**
 * Treatment-cost authority: one guild resolver prices every completed
 * treatment, the weed ladder stays the price of a mechanical pass, and a
 * disease profile can never price a spray of another guild.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  ledgerRecordsWeedOrder,
  weedChargeOrderTag,
  weedCompletionCharges,
  withWeedOrderTags,
} from '../../../src/farmbench/engine/agronomy.ts';
import { settleAgronomyCharges } from '../../../src/farmbench/engine/agronomy-charges.ts';
import { WEED_TOOL_ECONOMICS } from '../../../src/farmbench/engine/application-constraints.ts';
import {
  PEST_PROFILES,
  pestGuildForProduct,
  pestTreatmentChargeCents,
  pestTreatmentDecision,
  treatmentProfileForGuild,
} from '../../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#treatment-cost-authority]]
const catalog = await loadCatalogBundle();
const ACRES = 10;

function treatmentOrder(
  id: string,
  operation: WorkOrderState['operation'],
  effectData: WorkOrderState['effectData'],
): WorkOrderState {
  const state = buildStartingState(catalog);
  return {
    id,
    operation,
    fieldId: 'F-001',
    acres: ACRES,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData,
  } as unknown as WorkOrderState;
}

function stateWith(input: {
  readonly cropId: string;
  readonly stage: string;
  readonly settledProfileId?: string;
  readonly orders: readonly WorkOrderState[];
}): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((field) =>
      field.id !== 'F-001'
        ? field
        : {
            ...field,
            cropStand: {
              cropId: input.cropId,
              plantingYear: base.clock.yearIndex,
              plantingDay: 1,
              stage: input.stage,
              gddAccrued: 200,
            } as unknown as NonNullable<typeof field.cropStand>,
            ...(input.settledProfileId === undefined
              ? {}
              : {
                  cropQuality: {
                    cropId: input.cropId,
                    settledPestProfileId: input.settledProfileId,
                  },
                }),
          },
    ),
    workOrders: [...input.orders],
  };
}

describe('treatment cost authority', () => {
  test('a weeder pass on a waterhemp-settled field pays the weeder ladder', () => {
    const order = treatmentOrder('WO-WEEDER', 'weed', undefined);
    const state = stateWith({
      cropId: 'corn',
      stage: 'vegetative',
      settledProfileId: 'waterhemp',
      orders: [{ ...order, configuredAttachmentId: 'mechanical_weeder' }],
    });
    const waterhemp = PEST_PROFILES['waterhemp'];
    if (waterhemp === undefined) throw new Error('missing waterhemp profile');
    const charges = weedCompletionCharges(state, state.clock);
    expect(charges).toEqual([
      {
        orderId: 'WO-WEEDER',
        cents: WEED_TOOL_ECONOMICS.weeder.costCentsPerAcre * ACRES,
      },
    ]);
    expect(charges[0]?.cents).not.toBe(
      pestTreatmentChargeCents(waterhemp, ACRES),
    );
    const diseaseSettled = stateWith({
      cropId: 'dry_bean',
      stage: 'flowering',
      settledProfileId: 'dry_bean_sclerotinia',
      orders: [{ ...order, configuredAttachmentId: 'mechanical_weeder' }],
    });
    expect(weedCompletionCharges(diseaseSettled, diseaseSettled.clock)).toEqual(
      [
        {
          orderId: 'WO-WEEDER',
          cents: WEED_TOOL_ECONOMICS.weeder.costCentsPerAcre * ACRES,
        },
      ],
    );
  });

  test('a zero-rate spray posts no treatment charge', () => {
    const order = treatmentOrder('WO-ZERO-RATE', 'spray', {
      kind: 'spray_field',
      productId: 'fungicide-generic',
      rateLPerAcre: 0,
    });
    const state = stateWith({
      cropId: 'dry_bean',
      stage: 'flowering',
      settledProfileId: 'dry_bean_sclerotinia',
      orders: [order],
    });
    expect(weedCompletionCharges(state, state.clock)).toEqual([]);
  });

  test('a herbicide pass on a disease-settled field misses the disease price', () => {
    const order = treatmentOrder('WO-HERBICIDE', 'weed', {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    });
    const state = stateWith({
      cropId: 'dry_bean',
      stage: 'flowering',
      settledProfileId: 'dry_bean_sclerotinia',
      orders: [order],
    });
    const sclerotinia = PEST_PROFILES['dry_bean_sclerotinia'];
    if (sclerotinia === undefined) throw new Error('missing sclerotinia');
    expect(weedCompletionCharges(state, state.clock)).toEqual([
      {
        orderId: 'WO-HERBICIDE',
        cents: WEED_TOOL_ECONOMICS.herbicide.costCentsPerAcre * ACRES,
      },
    ]);
    expect(weedCompletionCharges(state, state.clock)[0]?.cents).not.toBe(
      pestTreatmentChargeCents(sclerotinia, ACRES),
    );
  });

  test('a fungicide pass debits the threshold cost exactly once on replay', () => {
    const order = treatmentOrder('WO-FUNGICIDE', 'spray', {
      kind: 'spray_field',
      productId: 'fungicide-generic',
      rateLPerAcre: 1,
    });
    const state = stateWith({
      cropId: 'dry_bean',
      stage: 'flowering',
      settledProfileId: 'dry_bean_sclerotinia',
      orders: [order],
    });
    const sclerotinia = PEST_PROFILES['dry_bean_sclerotinia'];
    if (sclerotinia === undefined) throw new Error('missing sclerotinia');
    const threshold = pestTreatmentDecision({
      profile: sclerotinia,
      pressure: 0.5,
      cropValueCentsPerAcre: 100_000,
    });
    const charges = weedCompletionCharges(state, state.clock);
    expect(charges).toEqual([
      {
        orderId: 'WO-FUNGICIDE',
        cents: threshold.treatmentCostCentsPerAcre * ACRES,
      },
    ]);
    const { ledger, totalChargeCents } = settleAgronomyCharges({
      ledger: state.ledger,
      completedClock: state.clock,
      burstRepairs: [],
      weedCharges: charges,
    });
    expect(totalChargeCents).toBe(threshold.treatmentCostCentsPerAcre * ACRES);
    const tagged = withWeedOrderTags(
      ledger,
      ledger.postings.length - 1,
      charges.map((charge) => charge.orderId),
    );
    expect(ledgerRecordsWeedOrder(tagged, 'WO-FUNGICIDE')).toBe(true);
    expect(
      tagged.postings.filter((posting) =>
        posting.orderIds?.includes(weedChargeOrderTag('WO-FUNGICIDE')),
      ),
    ).toHaveLength(1);
    expect(
      weedCompletionCharges({ ...state, ledger: tagged }, state.clock),
    ).toEqual([]);
  });

  test('a non-sclerotinia spray is never billed the sclerotinia price', () => {
    const order = treatmentOrder('WO-INSECTICIDE', 'spray', {
      kind: 'spray_field',
      productId: 'insecticide-generic',
      rateLPerAcre: 0.5,
    });
    const state = stateWith({
      cropId: 'dry_bean',
      stage: 'flowering',
      settledProfileId: 'dry_bean_sclerotinia',
      orders: [order],
    });
    const sclerotinia = PEST_PROFILES['dry_bean_sclerotinia'];
    if (sclerotinia === undefined) throw new Error('missing sclerotinia');
    const charges = weedCompletionCharges(state, state.clock);
    expect(
      charges.some(
        (charge) =>
          charge.cents === pestTreatmentChargeCents(sclerotinia, ACRES),
      ),
    ).toBe(false);
  });

  test('a herbicide spray on a waterhemp-settled field pays the weed profile', () => {
    const order = treatmentOrder('WO-WEED-SPRAY', 'spray', {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    });
    const state = stateWith({
      cropId: 'corn',
      stage: 'vegetative',
      settledProfileId: 'waterhemp',
      orders: [order],
    });
    const waterhemp = PEST_PROFILES['waterhemp'];
    if (waterhemp === undefined) throw new Error('missing waterhemp profile');
    expect(weedCompletionCharges(state, state.clock)).toEqual([
      {
        orderId: 'WO-WEED-SPRAY',
        cents: pestTreatmentChargeCents(waterhemp, ACRES),
      },
    ]);
  });

  test('the guild resolver keeps a settled profile inside its guild', () => {
    expect(pestGuildForProduct('herbicide-grass')).toBe('weed');
    expect(pestGuildForProduct('insecticide-generic')).toBe('insect');
    expect(pestGuildForProduct('fungicide-blight')).toBe('disease');
    expect(pestGuildForProduct('lime')).toBeUndefined();
    expect(
      treatmentProfileForGuild({
        cropId: 'dry_bean',
        guild: 'disease',
        settledProfileId: 'dry_bean_sclerotinia',
      })?.id,
    ).toBe('dry_bean_sclerotinia');
    expect(
      treatmentProfileForGuild({
        cropId: 'dry_bean',
        guild: 'insect',
        settledProfileId: 'dry_bean_sclerotinia',
      }),
    ).toBeUndefined();
  });
});
