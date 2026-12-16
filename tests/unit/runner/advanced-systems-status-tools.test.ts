/** Advanced-system status readers: climate regimes and non-scoring human baselines. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-runner#Runner unit tests#advanced-systems-status-tools]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

describe('advanced-system status tools', () => {
  test('get_climate reports the active regime, history and catalog definition', () => {
    const base = buildStartingState(catalog);
    const regimeId = catalog.climate?.regimes[0]?.id ?? 'climate-neutral';
    const regime = {
      id: 'CLIMATE-1',
      regimeId,
      kind: 'drought' as const,
      startedYearIndex: 1,
      startedDay: 1,
      endsYearIndex: 1,
      endsDay: 365,
      severity: 0.5,
    };
    const state = {
      ...base,
      climate: {
        regime,
        history: [],
        lastUpdateYearIndex: 1,
        lastUpdateDay: 1,
      },
    };
    const tool = requireTool('get_climate');
    expect(tool.placeholder).not.toBe(true);

    const result = tool.invoke(state, {}, { catalog });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      regime: { id: 'CLIMATE-1', regimeId },
      history: [],
      lastUpdateYearIndex: 1,
      lastUpdateDay: 1,
    });
    const definition = (result.data as { definition: { id: string } | null })
      .definition;
    expect(definition?.id).toBe(
      catalog.climate?.regimes.some((entry) => entry.id === regimeId)
        ? regimeId
        : undefined,
    );
  });

  test('get_human_baselines reports records and catalog cohorts separately', () => {
    const base = buildStartingState(catalog);
    const cohortId = catalog.humanBaselines?.cohorts[0]?.id ?? 'novice';
    const state = {
      ...base,
      humanBaseline: {
        records: [
          {
            id: 'HB-1',
            cohortId,
            participantId: 'participant-1',
            experience: 'novice' as const,
            startedYearIndex: 1,
            startedDay: 1,
          },
        ],
        lastUpdateYearIndex: 1,
        lastUpdateDay: 1,
      },
    };
    const tool = requireTool('get_human_baselines');
    expect(tool.placeholder).not.toBe(true);

    const result = tool.invoke(state, {}, { catalog });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      records: [{ id: 'HB-1', participantId: 'participant-1' }],
      lastUpdateYearIndex: 1,
      lastUpdateDay: 1,
    });
    expect(
      (result.data as { cohorts: readonly { id: string }[] }).cohorts.length,
    ).toBe(catalog.humanBaselines?.cohorts.length ?? 0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
