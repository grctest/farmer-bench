/** Regressions for the wave-C agent-readiness fixes (water, scripted sale, regrade, postharvest, root units). */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { runScriptedFarmYear } from '../../src/farmbench/runner/scripted.ts';

// @lat: [[unit#Unit test suite#agent-readiness-wave-c]]
describe('wave-C agent-readiness fixes', () => {
  test('buy_water_right commits a complete irrigation date and survives the next tick', async () => {
    const run = await createRun({ seed: 'water-regression' });
    const session = createSession(run);
    const sourceId = run.catalog.water.sources[0]?.id;
    expect(sourceId).toBeDefined();
    const bought = await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId,
      acres: 10,
    });
    expect(bought.code).toBe('OK');
    expect(session.run.state.water?.lastIrrigationYearIndex).toBe(0);
    expect(session.run.state.water?.lastIrrigationDay).toBe(1);
    const ended = await invokeTool(session, 'end_phase');
    expect(ended.code).toBe('OK');
  });

  test('irrigate_field survives completion and books pumped water', async () => {
    const run = await createRun({ seed: 'irrigate-regression' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: [
            ...session.run.state.machinery.machines,
            {
              machineId: 'M-PIVOT',
              equipmentId: 'irrigation_pivot',
              condition: 100,
              engineHours: 0,
              lastServiceEngineHours: 0,
              fullConditionValueCents: 1_000_000,
              resaleValueCents: 1_000_000,
            } as never,
          ],
        },
      },
    };
    const sourceId = run.catalog.water.sources[0]?.id;
    expect(sourceId).toBeDefined();
    const right = await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId,
      acres: 10,
    });
    expect(right.code).toBe('OK');
    const irrigated = await invokeTool(session, 'irrigate_field', {
      fieldId: 'F-001',
      mm: 1,
      machine_id: 'M-PIVOT',
      operator: 'W-owner',
    });
    expect(irrigated.code).toBe('OK');
    expect(session.run.state.water?.lastIrrigationDay).toBe(1);
    for (let i = 0; i < 3; i += 1) {
      expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    }
    const usedMl = (session.run.state.water?.rights ?? []).reduce(
      (sum, right) => sum + right.usedMl,
      0,
    );
    expect(usedMl).toBeGreaterThan(0);
  });

  test('scripted grain sale dries, hauls and books crop revenue', async () => {
    const result = await runScriptedFarmYear('wave-c-scripted-grain');
    expect(result.harvestedCropLots).toBeGreaterThan(0);
    expect(result.soldCropLots).toBeGreaterThanOrEqual(1);
    expect(result.rejectedCropLots).toBe(0);
    expect(result.cropSaleRevenueCents).toBeGreaterThan(0);
  }, 180_000);

  test('drying regrades a high-moisture lot and it sells for more', async () => {
    const run = await createRun({ seed: 'dry-regrade-regression' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-CORN',
            productId: 'corn_early',
            quantity: 1000,
            unit: 'bu',
            valueCents: 500_000,
            moisturePct: 24,
            grade: 'high moisture',
          },
        ],
      },
    };
    const dried = await invokeTool(session, 'manage_storage', {
      action: 'dry_batch',
      lotId: 'L-CORN',
      targetMoisturePct: 15,
    });
    expect(dried.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (item) => item.id === 'L-CORN',
    );
    expect(lot?.grade).toBe('US No. 2');
    expect(lot?.moisturePct).toBe(15);

    const staleRun = await createRun({ seed: 'dry-regrade-regression' });
    const staleSession = createSession(staleRun);
    staleSession.run = {
      ...staleSession.run,
      state: {
        ...staleSession.run.state,
        inventory: [
          ...staleSession.run.state.inventory,
          {
            id: 'L-CORN',
            productId: 'corn_early',
            quantity: lot?.quantity ?? 894,
            unit: 'bu',
            valueCents: lot?.valueCents ?? 447_000,
            moisturePct: 15,
            grade: 'high moisture',
          },
        ],
      },
    };
    for (const active of [session, staleSession]) {
      expect((await invokeTool(active, 'end_phase')).code).toBe('OK');
      expect((await invokeTool(active, 'end_phase')).code).toBe('OK');
    }
    const regradedSale = await invokeTool(session, 'sell_spot', {
      lotId: 'L-CORN',
      crop: 'corn_early',
      quantity: lot?.quantity ?? 894,
    });
    const staleSale = await invokeTool(staleSession, 'sell_spot', {
      lotId: 'L-CORN',
      crop: 'corn_early',
      quantity: lot?.quantity ?? 894,
    });
    expect(regradedSale.code).toBe('OK');
    expect(staleSale.code).toBe('OK');
    const regradedRevenue = accountBalanceCents(
      session.run.state.ledger,
      'crop_sales',
    );
    const staleRevenue = accountBalanceCents(
      staleSession.run.state.ledger,
      'crop_sales',
    );
    expect(regradedRevenue).toBeGreaterThan(staleRevenue);
  });

  test('process_harvest_lot mints a graded saleable lot', async () => {
    const run = await createRun({ seed: 'postharvest-regression' });
    const session = createSession(run);
    const built = await invokeTool(session, 'build_postharvest_line', {
      kind: 'wash_pack',
    });
    expect(built.code).toBe('OK');
    const lineId = (built.data as { lineId: string }).lineId;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-PROD',
            productId: 'potato',
            quantity: 1000,
            unit: 'kg',
            valueCents: 100_000,
            grade: 'US No. 2',
          },
        ],
      },
    };
    const processed = await invokeTool(session, 'process_harvest_lot', {
      lotId: 'L-PROD',
      lineId,
    });
    expect(processed.code).toBe('OK');
    const graded = session.run.state.inventory.find(
      (lot) => lot.id === 'L-PROD-GRADED',
    );
    expect(graded?.grade).toBe('A');
    expect(graded?.quantity).toBeGreaterThan(0);
    expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    const sale = await invokeTool(session, 'sell_spot', {
      lotId: 'L-PROD-GRADED',
      crop: 'potato',
      quantity: graded?.quantity ?? 970,
    });
    expect(sale.code).toBe('OK');
  });

  test('stores a tonne beet lot in a matching auto-created structure', async () => {
    const run = await createRun({ seed: 'root-unit-regression' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        finance: { ...session.run.state.finance, cashCents: 50_000_000 },
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-BEET',
            productId: 'sugar_beet',
            quantity: 353,
            unit: 't',
            valueCents: 100_000,
            storageQuality: {
              cropId: 'sugar_beet',
              curingDays: 20,
              storability: 0.858,
              storageLossPct: 0,
              storedYearIndex: 0,
              storedDay: 1,
            },
          },
        ],
      },
    };
    const stored = await invokeTool(session, 'store_root_crop', {
      lotId: 'L-BEET',
    });
    expect(stored.code).toBe('OK');
    const structureId = (stored.data as { structureId: string }).structureId;
    const structure = session.run.state.structures.find(
      (item) => item.id === structureId,
    );
    expect(structure?.capacityUnit).toBe('t');
    expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
  });
});
