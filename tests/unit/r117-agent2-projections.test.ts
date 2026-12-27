/** Round-117 agent-2 sweep: value-added batch input/output/trim projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../src/farmbench/engine/value-added-processing.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function processedState(): FarmState {
  const base = buildStartingState(catalog);
  const wealthy: FarmState = {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
    inventory: [
      ...base.inventory,
      {
        id: 'LOT-CHEESE-MILK',
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: 500_000,
      },
    ],
  };
  const built = buildProcessingLine(wealthy, 'cheese', wealthy.clock);
  if (!built.ok) throw new Error('cheese line did not build');
  const processed = processValueAddedBatch(
    built.state,
    built.data.id,
    'LOT-CHEESE-MILK',
    built.state.clock,
    true,
  );
  if (!processed.ok) throw new Error('cheese batch did not process');
  return processed.state;
}

describe('value-added batch outturn projection', () => {
  test('publishes input kg, output kg and trim loss per batch', () => {
    const observation = buildObservation(processedState(), {});
    const batch = (
      observation as unknown as {
        valueAdded?: {
          batches?: readonly {
            inputKg?: number;
            outputKg?: number;
            trimLossKg?: number;
          }[];
        };
      }
    ).valueAdded?.batches?.[0];
    expect(batch?.inputKg).toBe(100);
    expect(batch?.outputKg).toBeGreaterThan(0);
    expect(batch?.outputKg).toBeLessThan(100);
    expect(batch?.trimLossKg).toBeCloseTo(
      100 - (batch?.outputKg ?? 0),
      3,
    );
  });
});
