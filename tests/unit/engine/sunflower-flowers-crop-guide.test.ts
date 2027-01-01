/** sunflower_flowers entity-readiness regression SF-06: published cut windows. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { observabilityToolEntries } from '../../../src/farmbench/tools/registry/observability.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();

function guide(crop: string): Record<string, unknown> {
  const state = buildStartingState(catalog);
  const entry = observabilityToolEntries.find(
    (candidate: OrderedToolDefinition) =>
      candidate.tool.name === 'get_crop_guide',
  );
  if (entry === undefined) throw new Error('missing get_crop_guide');
  const result = entry.tool.invoke(state, { crop }, { catalog }) as {
    readonly code: string;
    readonly data: unknown;
  };
  expect(result.code).toBe('OK');
  return result.data as Record<string, unknown>;
}

describe('sunflower_flowers crop guide', () => {
  test('SF-06 get_crop_guide publishes the sunflower_flowers cut windows', () => {
    const data = guide('sunflower_flowers');
    const cutting = data['flowerCutting'] as Record<string, unknown>;
    expect(cutting['expectedCutsPerYear']).toBe(3);
    expect(cutting['maturityStage']).toBe('flowering');
    expect((cutting['cutWindows'] as unknown[]).length).toBe(3);
    expect(cutting['saleUnit']).toBe('bunch');
    const catalogDetail = data['catalogDetail'] as Record<string, unknown>;
    expect(catalogDetail['name']).toBe('Ornamental/sunflower cut flowers');
    expect(catalogDetail['cutting']).not.toBeNull();
  });
});
