/** Round-49b agent-2 sweep: pre-processing grade was/now ladder. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { gradeLadder } from '../../src/_astro/src/game/processing-plan.ts';

const catalog = await loadCatalogBundle();

describe('pre-processing grade', () => {
  test('gradeLadder reports the was grade when the engine published one', () => {
    const ladder = gradeLadder('B', undefined, 'A');
    expect(ladder.sentence).toContain('was A');
    expect(ladder.rungs.find((rung) => rung.state === 'current')?.label).toBe(
      'B',
    );
  });

  test('saleable lots forward preProcessingGrade from the stored lot', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      inventory: base.inventory.map((lot, index) =>
        index === 0
          ? { ...lot, grade: 'B', preProcessingGrade: 'A' }
          : lot,
      ),
    };
    const observation = buildObservation(state as never, {});
    const lot = (
      observation as {
        sales?: {
          saleableLots?: readonly {
            grade?: string | null;
            preProcessingGrade?: string | null;
          }[];
        };
      }
    ).sales?.saleableLots?.find((row) => row.preProcessingGrade === 'A');
    expect(lot?.grade).toBe('B');
    expect(lot?.preProcessingGrade).toBe('A');
  });
});
