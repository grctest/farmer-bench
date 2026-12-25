/** Round-5 work-order guards: pond reservations and spray cash cover. */
import '../../src/farmbench/engine/facade.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createOperationWorkOrder,
  createSprayWorkOrder,
} from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

async function base(): Promise<FarmState> {
  const run = await createRun({ seed: 'r5-work-guards', catalog });
  const state = run.state;
  return {
    ...state,
    finance: { ...state.finance, cashCents: 10_000_000 },
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              cropId: 'corn',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'vegetative',
              gddAccrued: 200,
            } as unknown as CropStand,
          }
        : field,
    ),
  };
}

describe('round-5 work-order guards', () => {
  test('createOperationWorkOrder refuses a field reserved by a fish pond', async () => {
    const state = await base();
    const withPond = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ponds: [{ id: 'POND-R5', fieldId: FIELD }],
        },
      },
    } as unknown as FarmState;
    const result = createOperationWorkOrder(withPond, 'till', {
      fieldId: FIELD,
    });
    expect(result.code).toBe('FIELD_UNAVAILABLE');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'get_fish_pond_status',
    );
  });

  test('createSprayWorkOrder refuses when cash and credit cannot cover the spray charge', async () => {
    const state = await base();
    const broke = {
      ...state,
      finance: {
        ...state.finance,
        cashCents: 0,
        debtCents: 0,
        operatingLineCents: 0,
      },
      inventory: [
        ...state.inventory,
        {
          id: 'L-R5-HB',
          productId: 'herbicide-broadleaf',
          quantity: 10_000,
          unit: 'L',
          valueCents: 1_000_000,
        },
      ],
    } as unknown as FarmState;
    const result = createSprayWorkOrder(
      broke,
      {
        fieldId: FIELD,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
      { catalog, seed: 'r5-work-guards' },
    );
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    const data = result.data as {
      enablingTool?: string;
      requiredCents?: number;
    };
    expect(data.enablingTool).toBe('borrow_operating_line');
    expect(data.requiredCents ?? 0).toBeGreaterThan(0);
  });
});
