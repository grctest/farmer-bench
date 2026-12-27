/** Round-118 agent-2 sweep: source grade/value persisted on the processing batch. */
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
        grade: 'B',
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

describe('processing batch source reconciliation', () => {
  test('persists the consumed lot grade and value on the batch', () => {
    const state = processedState();
    const batch = state.extendedSystems?.valueAdded?.batches[0];
    expect(batch?.sourceGrade).toBe('B');
    expect(batch?.sourceValueCents).toBeGreaterThan(0);
  });

  test('publishes the source grade and value on the batch observation', () => {
    const observation = buildObservation(processedState(), {});
    const batch = (
      observation as unknown as {
        valueAdded?: {
          batches?: readonly {
            sourceGrade?: string;
            sourceValueCents?: number;
          }[];
        };
      }
    ).valueAdded?.batches?.[0];
    expect(batch?.sourceGrade).toBe('B');
    expect(batch?.sourceValueCents).toBeGreaterThan(0);
  });
});
