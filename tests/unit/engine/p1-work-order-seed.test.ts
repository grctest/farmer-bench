/** P1 capacity honesty: a queued planting does not spend seed or cash. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-work-order-seed]]
describe('P1 planting seed timing', () => {
  test('a QUEUED order leaves inventory and cash untouched', async () => {
    const run = await createRun({ seed: 'p1-plant-queued' });
    const baseField = run.state.fields[0];
    expect(baseField).toBeDefined();
    if (baseField === undefined) return;
    const { cropStand: _cropStand, ...fieldRest } = baseField;
    void _cropStand;
    const secondField = { ...fieldRest, id: 'F-TEST-2' };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [baseField, secondField],
        inventory: [
          ...run.state.inventory,
          {
            id: 'L-SEED-CORN-EARLY',
            productId: 'seed-corn_early',
            quantity: 100_000,
            unit: 'seeds',
            valueCents: 100_000,
          },
        ],
      },
    });
    const fields = [baseField.id, secondField.id];
    const first = await invokeTool(session, 'plant_field', {
      field_id: fields[0],
      crop: 'corn_early',
      seed_units: 10,
      frostOverride: true,
    });
    expect(['OK', 'QUEUED']).toContain(first.code);
    const inventoryBefore = structuredClone(session.run.state.inventory);
    const cashBefore = session.run.state.finance.cashCents;
    const ledgerBefore = session.run.state.ledger.postings.length;
    const second = await invokeTool(session, 'plant_field', {
      field_id: fields[1],
      crop: 'corn_early',
      seed_units: 10,
      frostOverride: true,
    });
    expect(second.code).toBe('QUEUED');
    expect(session.run.state.workOrders.at(-1)?.status).toBe('queued');
    const seedLotBefore = inventoryBefore.find(
      (lot) => lot.productId === 'seed-corn_early',
    );
    const seedLotAfter = session.run.state.inventory.find(
      (lot) => lot.productId === 'seed-corn_early',
    );
    expect(seedLotAfter?.quantity).toBe(seedLotBefore?.quantity ?? 0);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state.ledger.postings.length).toBe(ledgerBefore);
  });
});
