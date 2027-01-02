/** Safe-integer quantity contract: fractional inventory is rejected, writers round. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyFertilizerWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { consumeInventoryQuantity } from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#safe integer quantity contract]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function withLot(state: FarmState, lot: InventoryLotState): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

describe('safe integer quantity contract', () => {
  test('invariant hub rejects fractional count and volume lot quantities but allows continuous mass', () => {
    const state = base();
    for (const unit of ['bu', 'bunch', 'L']) {
      const lot: InventoryLotState = {
        id: 'L-FRAC',
        productId: unit === 'L' ? 'diesel' : 'potato',
        quantity: 0.5,
        unit,
        valueCents: 100,
      };
      expect(() => assertStateInvariants(withLot(state, lot))).toThrow(
        /negative or unsafe quantity/,
      );
    }
    for (const unit of ['kg', 'lb', 'cwt', 'short_ton', 'tonne', 't']) {
      const lot: InventoryLotState = {
        id: 'L-FRAC-MASS',
        productId: 'potato',
        quantity: 0.5,
        unit,
        valueCents: 100,
      };
      expect(() => assertStateInvariants(withLot(state, lot))).not.toThrow();
    }
    const wholeGrace = withLot(state, {
      id: 'L-WHOLE',
      productId: 'potato',
      quantity: 2,
      unit: 'kg',
      valueCents: 100,
    });
    expect(() => assertStateInvariants(wholeGrace)).not.toThrow();
  });

  test('consumeInventoryQuantity rejects a fractional settlement quantity', () => {
    const state = withLot(base(), {
      id: 'L-SALE',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 4_000,
    });
    expect(() =>
      consumeInventoryQuantity(state.inventory, 'L-SALE', 0.5),
    ).toThrow('settlement quantity must be a non-negative safe integer');
  });

  test('fertilise_field rounds the applied rate and accepts persisted field names', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    session.run = {
      ...session.run,
      state: withLot(session.run.state, {
        id: 'L-FERT',
        productId: 'fertilizer-n',
        quantity: 5_000,
        unit: 'lb',
        valueCents: 100_000,
      }),
    };
    const queued = await invokeTool(session, 'fertilise_field', {
      field_id: field.id,
      product_id: 'fertilizer-n',
      rate_lb_ac: 12.345,
    });
    expect(queued.code).toBe('QUEUED');
    const order = session.run.state.workOrders[0];
    if (order === undefined || order.effectData === undefined) {
      throw new TypeError('missing work order');
    }
    const applied = applyFertilizerWorkOrder(
      session.run.state,
      order,
      order.effectData as Extract<
        NonNullable<typeof order.effectData>,
        { readonly kind: 'fertilize_soil' }
      >,
      session.run.state.clock,
    );
    const lot = applied.inventory.find((entry) => entry.id === 'L-FERT');
    expect(lot?.quantity).toBe(4506);
    expect(Number.isSafeInteger(lot?.quantity ?? NaN)).toBe(true);
    expect(() => assertStateInvariants(applied)).not.toThrow();
    const alias = await invokeTool(session, 'fertilise_field', {
      field_id: field.id,
      product_id: 'fertilizer-n',
      rateLbPerAcre: 24,
    });
    expect(['QUEUED', 'OK']).toContain(alias.code);
  });

  test('processHarvestLot stores whole cwt units and refuses a used-out line', () => {
    let state = {
      ...base(),
      finance: { ...base().finance, cashCents: 100_000_000 },
    };
    const built = buildPostharvestLine(state, 'grader_sizer', state.clock);
    if (!built.ok) throw new TypeError('post-harvest line build failed');
    state = withLot(built.state, {
      id: 'L-CWT',
      productId: 'potato',
      quantity: 1_000,
      unit: 'cwt',
      valueCents: 5_000_000,
    });
    const line = state.structures.find((entry) => entry.id.startsWith('POST-'));
    if (line === undefined) throw new TypeError('missing post-harvest line');
    const first = processHarvestLot(state, 'L-CWT', line.id, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('grading failed');
    const raw = first.state.inventory.find((lot) => lot.id === 'L-CWT');
    const graded = first.state.inventory.find((lot) =>
      lot.id.startsWith('L-CWT-GRADED'),
    );
    expect(Number.isSafeInteger(raw?.quantity ?? NaN)).toBe(true);
    expect(Number.isSafeInteger(graded?.quantity ?? NaN)).toBe(true);
    expect(() => assertStateInvariants(first.state)).not.toThrow();
    const second = processHarvestLot(
      first.state,
      'L-CWT',
      line.id,
      first.state.clock,
    );
    expect(second).toMatchObject({ ok: false, code: 'CAPACITY_EXCEEDED' });
  });

  test('observation exposes lot quantity, unit and value', () => {
    const observation = buildObservation(base());
    const lots = observation.v6?.storageCondition.lots ?? [];
    expect(lots.length).toBeGreaterThan(0);
    for (const lot of lots) {
      expect(typeof lot.quantity).toBe('number');
      expect(Number.isSafeInteger(lot.quantity)).toBe(true);
      expect(typeof lot.unit).toBe('string');
      expect(typeof lot.valueCents).toBe('number');
    }
  });
});
