/** Entity-readiness regressions for the lime input (findings L-01..L-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  applyLime,
  LIME_NEUTRAL_PH,
  LIME_SATURATION_TONS_PER_ACRE,
  LIME_TON_LB,
} from '../../../src/farmbench/engine/soil.ts';
import { limeRecommendationTonsPerAcre } from '../../../src/farmbench/engine/soil-variable-rate.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createLimeWorkOrder } from '../../../src/farmbench/tools/registry-work-order-lime.ts';
import { reservedInventoryQuantity } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const context = { catalog };
const SPREADER_ID = 'M-LIME-READY-SPREADER';

function limeState(ph: number, limeTons: number): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 50_000_000 },
    fields: base.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            // One hopper load fits a whole-field 2 t/ac pass at this acreage.
            acres: 0.2,
            soil: { ...field.soil, ph },
            zones: undefined,
            managementZones: undefined,
          }
        : field,
    ),
    inventory: [
      ...base.inventory,
      {
        id: 'L-LIME-READY',
        productId: 'lime',
        quantity: limeTons,
        unit: 't',
        valueCents: Math.round(limeTons * 3_500),
      },
    ],
    machinery: {
      ...base.machinery,
      machines: [
        ...base.machinery.machines,
        {
          machineId: SPREADER_ID,
          equipmentId: 'lime_capable_spreader',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          fullConditionValueCents: 2_400_000,
          resaleValueCents: 2_400_000,
          winterDiesel: true,
          configure: { installedOptions: ['lime_spreader_kit'] },
        } as never,
      ],
    },
  };
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

function completedLimePass(
  state: FarmState,
  args: Record<string, unknown>,
): FarmState {
  const booked = createLimeWorkOrder(
    state,
    {
      fieldId: 'F-001',
      spreaderId: SPREADER_ID,
      ...args,
    },
    context,
  );
  expect(['OK', 'QUEUED']).toContain(booked.code);
  const order = booked.state.workOrders.find(
    (candidate) => candidate.effectData?.kind === 'lime_soil',
  );
  if (order === undefined) throw new Error('missing lime work order');
  return applyCropWorkOrderCompletion(
    booked.state,
    { ...order, status: 'complete', progressPct: 100 },
    catalog.crops,
    booked.state.clock,
  );
}

describe('L-01 applyLime never acidifies a soil at or above the neutral target', () => {
  test('lime leaves a soil above 6.8 unchanged', () => {
    const soil = { ...firstField(limeState(6.9, 10)).soil };
    expect(applyLime(soil, 1).ph).toBe(6.9);
    expect(applyLime(soil, 5).ph).toBe(6.9);
  });

  test('an acidic soil still moves toward the neutral target', () => {
    const soil = { ...firstField(limeState(5.5, 10)).soil };
    const limed = applyLime(soil, 2);
    expect(limed.ph).toBeGreaterThan(5.5);
    expect(Math.abs(limed.ph - LIME_NEUTRAL_PH)).toBeLessThanOrEqual(0.01);
  });
});

describe('L-02 the recommendation never exceeds the pH saturation rate', () => {
  test('a saturated rate reaches the target and the recommendation is capped', () => {
    const rate = limeRecommendationTonsPerAcre({
      ph: 5.5,
      targetPh: LIME_NEUTRAL_PH,
    });
    expect(rate).toBeLessThanOrEqual(LIME_SATURATION_TONS_PER_ACRE);
    const soil = { ...firstField(limeState(5.5, 100)).soil };
    expect(
      Math.abs(applyLime(soil, rate).ph - LIME_NEUTRAL_PH),
    ).toBeLessThanOrEqual(0.01);
  });

  test('apply_lime warns that tonnage above saturation is wasted cost', () => {
    const state = limeState(5.5, 400);
    const booked = createLimeWorkOrder(
      state,
      {
        fieldId: 'F-001',
        tonsPerAcre: 5,
        acres: 0.05,
        spreaderId: SPREADER_ID,
        incorporationPlanned: true,
      },
      context,
    );
    const warnings = (booked.data as { warnings?: string[] }).warnings ?? [];
    expect(
      warnings.some((warning) => warning.includes('over-application')),
    ).toBe(true);
    expect(
      warnings.some((warning) =>
        warning.includes(String(LIME_SATURATION_TONS_PER_ACRE)),
      ),
    ).toBe(true);
  });
});

describe('L-03 surface pass plus tillage reaches the neutral target', () => {
  test('a surface pass stays pending at 30% and tillage completes the booked rate', () => {
    const state = limeState(5.0, 100);
    const surfaceOnly = completedLimePass(state, { tonsPerAcre: 2 });
    const pendingField = firstField(surfaceOnly);
    expect(pendingField.lime?.status).toBe('applied_pending_incorporation');
    expect(pendingField.lime?.pendingTonsPerAcre).toBe(2);
    expect(pendingField.soil.ph).toBeGreaterThan(5.0);
    expect(pendingField.soil.ph).toBeLessThan(6.0);

    const tilled = applyFieldOperationCompletion(
      surfaceOnly,
      {
        id: 'WO-LIME-TILL',
        fieldId: 'F-001',
        operation: 'till',
        status: 'proposed',
        acres: 40,
        progressPct: 0,
        startedTick: surfaceOnly.clock.ticks,
        lastProgressTick: surfaceOnly.clock.ticks,
      } as never,
      surfaceOnly.clock,
    );
    const tilledField = firstField(tilled);
    expect(tilledField.lime?.status).toBe('incorporated');
    expect(tilledField.lime?.pendingTonsPerAcre).toBeUndefined();
    expect(Math.abs(tilledField.soil.ph - LIME_NEUTRAL_PH)).toBeLessThanOrEqual(
      0.01,
    );
  });
});

describe('L-04 observation expected pH matches the default surface booking', () => {
  test('default and incorporated expectations match the apply_lime preview', () => {
    const state = limeState(5.5, 100);
    const advice = buildObservation(state).fields[0]?.limeAdvice;
    expect(advice).toBeDefined();
    if (advice === undefined) return;
    const surface = createLimeWorkOrder(
      state,
      {
        fieldId: 'F-001',
        tonsPerAcre: advice.tonsPerAcre,
        spreaderId: SPREADER_ID,
      },
      context,
    );
    const surfaceData = surface.data as {
      tonsPerAcre?: number;
      expectedPhDelta?: number;
    };
    expect(advice.tonsPerAcre).toBe(surfaceData.tonsPerAcre ?? -1);
    expect(advice.expectedPhDelta).toBe(surfaceData.expectedPhDelta ?? -1);
    const incorporated = createLimeWorkOrder(
      state,
      {
        fieldId: 'F-001',
        tonsPerAcre: advice.tonsPerAcre,
        spreaderId: SPREADER_ID,
        incorporationPlanned: true,
      },
      context,
    );
    const incorporatedData = incorporated.data as { expectedPhDelta?: number };
    expect(advice.incorporatedExpectedPhDelta).toBe(
      incorporatedData.expectedPhDelta ?? -1,
    );
    expect(advice.incorporationRequired).toBe(true);
  });
});

describe('L-05 an activation refusal does not leave a reserving lime order', () => {
  test('a machine that cannot carry the spreader is refused without residue', () => {
    const state = limeState(5.5, 100);
    const tractor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    if (tractor === undefined) throw new Error('missing tractor');
    const before = {
      orders: state.workOrders.length,
      reserved: reservedInventoryQuantity(state, (effect) =>
        effect.kind === 'lime_soil' ? effect.tonsPerAcre : null,
      ),
    };
    const refused = createLimeWorkOrder(
      state,
      {
        fieldId: 'F-001',
        tonsPerAcre: 2,
        spreaderId: SPREADER_ID,
        machineId: tractor.machineId,
        operatorId: 'W-owner',
      },
      context,
    );
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(refused.state.workOrders.length).toBe(before.orders);
    expect(
      reservedInventoryQuantity(refused.state, (effect) =>
        effect.kind === 'lime_soil' ? effect.tonsPerAcre : null,
      ),
    ).toBe(before.reserved);
  });
});

describe('L-06 order_input accepts productId and product_id', () => {
  const order = findTool('order_input');
  if (order === undefined) throw new Error('missing order_input');

  test('both product aliases reach the handler', () => {
    for (const args of [
      { product_id: 'lime', quantity: 1 },
      { productId: 'lime', quantity: 1 },
      { product: 'lime', quantity: 1 },
      { item: 'lime', quantity: 1 },
    ]) {
      const result = order.invoke(limeState(6.5, 0), args, context);
      expect(result.code).toBe('OK');
    }
  });

  test('an unknown product id still reports the supplied id', () => {
    const result = order.invoke(
      limeState(6.5, 0),
      { product_id: 'not-a-product', quantity: 1 },
      context,
    );
    expect(result.code).toBe('UNKNOWN_ID');
    expect((result.data as { productId?: string }).productId).toBe(
      'not-a-product',
    );
  });
});

describe('L-07 apply_lime binds the owned kitted spreader', () => {
  test('a kitted spreader and tractor pair up and activate the pass', () => {
    const state = limeState(5.5, 100);
    const booked = createLimeWorkOrder(
      state,
      {
        fieldId: 'F-001',
        tonsPerAcre: 2,
        spreaderId: SPREADER_ID,
        incorporationPlanned: true,
      },
      context,
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.state.workOrders.find(
      (candidate) => candidate.effectData?.kind === 'lime_soil',
    );
    if (order?.effectData?.kind !== 'lime_soil') {
      throw new Error('missing lime effect');
    }
    expect(order.effectData.spreaderId).toBe(SPREADER_ID);
    expect(['active', 'queued']).toContain(order.status);
    // A real capability pairing, not a phase-capacity queue.
    if (order.status === 'queued') {
      expect(order.queuedReason).not.toBe('phase_capacity');
    }
  });

  test('omitting spreaderId points at the owned kitted unit, not a purchase', () => {
    const refused = createLimeWorkOrder(
      limeState(5.5, 100),
      { fieldId: 'F-001', tonsPerAcre: 2 },
      context,
    );
    expect(refused.code).toBe('LIME_SPREADER_REQUIRED');
    const data = refused.data as {
      enablingTool?: string;
      enablingArgs?: { spreaderId?: string };
    };
    expect(data.enablingTool).toBe('apply_lime');
    expect(data.enablingArgs?.spreaderId).toBe(SPREADER_ID);
  });

  test('without a kitted spreader the refusal names the purchase', () => {
    const base = limeState(5.5, 100);
    const state: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.filter(
          (machine) => machine.machineId !== SPREADER_ID,
        ),
      },
    };
    const refused = createLimeWorkOrder(
      state,
      { fieldId: 'F-001', tonsPerAcre: 2 },
      context,
    );
    expect(refused.code).toBe('LIME_SPREADER_REQUIRED');
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'buy_machine',
    );
  });
});

describe('L-08 the lime ton conversion is published and consumed', () => {
  test('one ton per acre over the field consumes acres × rate tons', () => {
    expect(LIME_TON_LB).toBe(2000);
    const state = limeState(5.5, 100);
    const booked = createLimeWorkOrder(
      state,
      {
        fieldId: 'F-001',
        tonsPerAcre: 1,
        spreaderId: SPREADER_ID,
        incorporationPlanned: true,
      },
      context,
    );
    const data = booked.data as {
      tonDefinition?: { lb?: number; unit?: string };
    };
    expect(data.tonDefinition?.lb).toBe(LIME_TON_LB);
    expect(data.tonDefinition?.unit).toBe('t');
    const field = firstField(booked.state);
    const after = completedLimePass(state, {
      tonsPerAcre: 1,
      incorporationPlanned: true,
    });
    const remaining = after.inventory
      .filter((lot) => lot.productId === 'lime' && lot.unit === 't')
      .reduce((total, lot) => total + lot.quantity, 0);
    expect(remaining).toBe(100 - field.acres);
  });

  test('a soil amendment that is not priced per ton is refused', () => {
    const refused = createLimeWorkOrder(
      limeState(5.5, 100),
      { fieldId: 'F-001', tonsPerAcre: 1, productId: 'compost' },
      context,
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
  });
});

describe('L-09 order_input echoes supplied price keys', () => {
  const order = findTool('order_input');
  if (order === undefined) throw new Error('missing order_input');

  test('a caller price is echoed in ignoredArgs, never used', () => {
    const result = order.invoke(
      limeState(6.5, 0),
      { product: 'lime', quantity: 1, priceCents: 1 },
      context,
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      ignoredArgs?: string[];
      priceAuthority?: string;
      unitPriceCents?: number;
    };
    expect(data.ignoredArgs).toContain('priceCents');
    expect(data.priceAuthority).toBe('catalog-derived');
    expect(data.unitPriceCents).not.toBe(1);
  });

  test('a normal order reports no ignoredArgs', () => {
    const result = order.invoke(
      limeState(6.5, 0),
      { product: 'lime', quantity: 1 },
      context,
    );
    expect(
      (result.data as { ignoredArgs?: string[] }).ignoredArgs,
    ).toBeUndefined();
  });
});

describe('L-10 recoverable refusals name the enabling tool', () => {
  test('insufficient inventory points at order_input', () => {
    const refused = createLimeWorkOrder(
      limeState(5.5, 0),
      { fieldId: 'F-001', tonsPerAcre: 2, spreaderId: SPREADER_ID },
      context,
    );
    expect(refused.code).toBe('INSUFFICIENT_INVENTORY');
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'order_input',
    );
  });

  test('insufficient funds point at the operating line', () => {
    const order = findTool('order_input');
    if (order === undefined) throw new Error('missing order_input');
    const base = limeState(6.5, 0);
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 0 },
    };
    const refused = order.invoke(
      state,
      { product: 'lime', quantity: 1 },
      context,
    );
    expect(['INSUFFICIENT_FUNDS', 'COD_REQUIRED']).toContain(refused.code);
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'borrow_operating_line',
    );
  });
});

describe('L-11 the observation discloses the spreader prerequisite', () => {
  test('no kitted spreader advertises the missing prerequisite', () => {
    const base = limeState(5.5, 100);
    const state: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.filter(
          (machine) => machine.machineId !== SPREADER_ID,
        ),
      },
    };
    const advice = buildObservation(state).fields[0]?.limeAdvice;
    expect(advice?.requires).toContain(
      'lime_capable_spreader:lime_spreader_kit',
    );
    expect(advice?.prerequisiteEnablingTool).toBe('buy_machine');
    expect(advice?.prerequisiteHint).toContain('lime_spreader_kit');
  });

  test('an owned kitted spreader clears the missing-prerequisite advisory', () => {
    const advice = buildObservation(limeState(5.5, 100)).fields[0]?.limeAdvice;
    expect(advice?.requires).toContain(
      'lime_capable_spreader:lime_spreader_kit',
    );
    expect(advice?.prerequisiteMissing).toBeUndefined();
  });
});
