/** Wave C integrity regressions: no hidden truth, honest no-ops, per-day capacity. */
import { describe, expect, test } from 'bun:test';
import { pestPressureComponents } from '../../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  processValueAddedBatch,
  type ValueAddedState,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#wave-c-integrity]]
describe('hidden truth stays inside the engine', () => {
  test('get_advice never publishes the underlying truth', async () => {
    const session = createSession(await createRun({ seed: 'wave-c-advice' }));
    const result = await invokeTool(session, 'get_advice', {
      source: 'crop_consultant',
      topic: 'price',
    });
    expect(result.code).toBe('OK');
    const observation = (
      result.data as { observation: Record<string, unknown> }
    ).observation;
    expect(observation['truth']).toBeUndefined();
    expect(observation['error']).toBeUndefined();
    expect(observation['errorBand']).toBeDefined();
    expect(observation['value']).toBeDefined();
    expect(observation['accuracy']).toBeDefined();
  });

  test('scout_field reports noisy observations, not raw pest truth', async () => {
    const run = await createRun({ seed: 'wave-c-scout' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((field) => ({
          ...field,
          cropStand: {
            cropId: 'corn_early',
            stage: 'vegetative',
            plantingDay: 1,
            plantingYear: 0,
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
          } as NonNullable<FarmState['fields'][number]['cropStand']>,
        })),
      },
    };
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const result = await invokeTool(session, 'scout_field', {
      field_id: fieldId,
      focus: 'pest',
    });
    expect(result.code).toBe('OK');
    const data = result.data as { weeds: number; insects: number };
    const truth = pestPressureComponents(
      'wave-c-scout',
      session.run.state.clock.day,
      fieldId,
      'corn_early',
      0,
    );
    expect(Math.round(truth.weeds * 100) / 100).not.toBe(data.weeds);
  });
});

describe('honest no-op tools and bounded capacity', () => {
  test('place_limit_order parks a resting order and declares no simulated fill', async () => {
    const session = createSession(await createRun({ seed: 'wave-c-limit' }));
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'place_limit_order', {
      productId: 'corn',
      quantity: 100,
      priceCents: 500,
      expiresDay: 10,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      status: string;
      fillSimulated: boolean;
      cashEffectCents: number;
    };
    expect(data.status).toBe('resting');
    expect(data.fillSimulated).toBe(false);
    expect(data.cashEffectCents).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(before);
  });

  test('a limit order naming a non-bushel lot is refused at placement', async () => {
    const session = createSession(
      await createRun({ seed: 'wave-c-limit-unit' }),
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'LOT-WOOL-1',
            productId: 'wool',
            quantity: 100,
            unit: 'lb',
            valueCents: 10_000,
          },
        ],
      },
    };
    const refused = await invokeTool(session, 'place_limit_order', {
      inventoryLotId: 'LOT-WOOL-1',
      quantity: 100,
      priceCents: 500,
      expiresDay: 10,
    });
    expect(refused.code).toBe('NON_BUSHEL_LOT');
    expect((refused as { readonly harness?: boolean }).harness).not.toBe(true);
    expect(session.harnessErrors).toHaveLength(0);
    expect(refused.data).toMatchObject({
      expectedUnit: 'bu',
      actualUnit: 'lb',
      lotId: 'LOT-WOOL-1',
    });
    expect(
      session.run.state.scheduled.some((item) => item.kind === 'limit_order'),
    ).toBe(false);
  });

  test('cancel and amend remove or replace a resting limit order', async () => {
    const session = createSession(
      await createRun({ seed: 'wave-c-limit-manage' }),
    );
    const placed = await invokeTool(session, 'place_limit_order', {
      productId: 'corn',
      quantity: 100,
      priceCents: 500,
      expiresDay: 10,
    });
    expect(placed.code).toBe('OK');
    const orderId = (placed.data as { id: string }).id;
    const amended = await invokeTool(session, 'amend_limit_order', {
      orderId,
      priceCents: 550,
      quantity: 50,
    });
    expect(amended.code).toBe('OK');
    const row = session.run.state.scheduled.find((item) => item.id === orderId);
    expect(row?.amountCents).toBe(550);
    expect(row?.quantity).toBe(50);
    const cancelled = await invokeTool(session, 'cancel_limit_order', {
      orderId,
    });
    expect(cancelled.code).toBe('OK');
    expect(
      session.run.state.scheduled.some((item) => item.id === orderId),
    ).toBe(false);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'LIMIT_ORDER_CANCELLED',
      ),
    ).toBe(true);
    const again = await invokeTool(session, 'cancel_limit_order', { orderId });
    expect(again.code).toBe('UNKNOWN_ORDER');
  });

  test('value-added capacity is shared across batches in one day', async () => {
    const run = await createRun({ seed: 'wave-c-capacity' });
    const valueAdded: ValueAddedState = {
      lines: [
        {
          id: 'VAL-LINE-1',
          kind: 'cheese',
          installedYearIndex: 0,
          installedDay: 1,
        },
      ],
      batches: [],
    };
    let state: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
      extendedSystems: {
        ...run.state.extendedSystems,
        valueAdded,
      },
      inventory: [
        ...run.state.inventory,
        {
          id: 'RAW-MILK-A',
          productId: 'milk',
          quantity: 100,
          unit: 'kg',
          valueCents: 42_000,
          grade: 'A',
        },
        {
          id: 'RAW-MILK-B',
          productId: 'milk',
          quantity: 100,
          unit: 'kg',
          valueCents: 42_000,
          grade: 'A',
        },
      ],
    };
    const first = processValueAddedBatch(
      state,
      'VAL-LINE-1',
      'RAW-MILK-A',
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    state = first.state;
    const second = processValueAddedBatch(
      state,
      'VAL-LINE-1',
      'RAW-MILK-B',
      state.clock,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(
      second.state.extendedSystems?.valueAdded?.processedTodayKgByLine?.[
        'VAL-LINE-1'
      ],
    ).toBeGreaterThan(0);
  });
});
