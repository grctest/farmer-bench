/** Dispatcher regressions for the dryland / water-limited stress flow. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#dryland-water-limited-stress]]
describe('dryland water-limited dispatcher flow', () => {
  test('a purchased river right lifts the well cap but still binds a 20 mm pass', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    const boughtData = bought.data as {
      annualLimitMl?: number;
      capacityLpm?: number;
    };
    expect(boughtData.annualLimitMl).toBe(80);
    expect(boughtData.capacityLpm).toBeGreaterThan(0);
    const pass = await invokeTool(session, 'irrigate_field', {
      fieldId: 'F-001',
      mm: 20,
    });
    expect(pass.code).toBe('WELL_CAPACITY_EXCEEDED');
    expect((pass.data as { enablingTool?: string }).enablingTool).toBe(
      'irrigate_field',
    );
  });

  test('status reads accept planned values and scope imagery to one field', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_water_status', {
      plannedMm: 5,
      plannedAcres: 40,
    });
    expect(status.code).toBe('OK');
    const fields = (
      status.data as { fields?: { projectedEnergyCostCents?: number }[] }
    ).fields;
    expect(fields?.[0]?.projectedEnergyCostCents).toBeGreaterThan(0);

    const ordered = await invokeTool(session, 'order_imagery', {
      fieldId: 'F-001',
      productId: 'drone_thermal',
    });
    expect(ordered.code).toBe('OK');
    const scoped = await invokeTool(session, 'get_imagery_status', {
      fieldId: 'F-001',
    });
    expect(scoped.code).toBe('OK');
    const orders = (scoped.data as { orders?: unknown[] }).orders;
    expect(orders).toHaveLength(1);
    const unknown = await invokeTool(session, 'get_imagery_status', {
      fieldId: 'F-404',
    });
    expect(unknown.code).toBe('UNKNOWN_FIELD');
  });

  test('test_well is capped per crop year and partial-field rights are refused', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    // A fresh 100-condition well needs no service and must not be billed.
    const cashBeforeFresh = session.run.state.finance.cashCents;
    const fresh = await invokeTool(session, 'test_well', {
      fieldId: 'F-001',
    });
    expect(fresh.code).toBe('ALREADY_CONTAINED');
    expect(session.run.state.finance.cashCents).toBe(cashBeforeFresh);
    // Pumping wear lowers well condition; a test then restores +5 once a year.
    const wornState = {
      ...session.run.state,
      water: {
        ...(session.run.state.water ?? {
          rights: [],
          wells: [],
          irrigationEvents: [],
        }),
        wells: (session.run.state.water?.wells ?? []).map((well) =>
          well.id === 'WELL-F-001' ? { ...well, condition: 90 } : well,
        ),
      },
    };
    const wornSession = createSession({ ...session.run, state: wornState });
    const first = await invokeTool(wornSession, 'test_well', {
      fieldId: 'F-001',
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(wornSession, 'test_well', {
      fieldId: 'F-001',
    });
    expect(second.code).toBe('ALREADY_CONTAINED');

    const partial = await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId: 'river_surface_right',
      acres: 20,
    });
    expect(partial.code).toBe('VALIDATION_ERROR');
  });
});
