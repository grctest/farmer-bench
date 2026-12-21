/** Line decommission tools are the supported exit for line capital. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildPostharvestLine } from '../../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#structure-line-lifecycle]]
const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

describe('line decommission exits', () => {
  test('a live post-harvest line blocks its structure sale until decommissioned', () => {
    const state = buildStartingState(catalog);
    const built = buildPostharvestLine(state, 'wash_pack', state.clock);
    if (!built.ok) throw new Error(`build failed ${built.code}`);
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new Error('missing line id');
    const refused = tool('sell_structure').invoke(
      built.state,
      { structureId: lineId },
      { catalog },
    );
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'decommission_postharvest_line',
    );
    const decommissioned = tool('decommission_postharvest_line').invoke(
      built.state,
      { lineId },
      { catalog },
    );
    expect(decommissioned.code).toBe('OK');
    const sold = tool('sell_structure').invoke(
      decommissioned.state,
      { structureId: lineId },
      { catalog },
    );
    expect(sold.code).toBe('OK');
  });

  test('an unknown line is refused without mutation', () => {
    const state = buildStartingState(catalog);
    for (const name of [
      'decommission_postharvest_line',
      'decommission_processing_line',
    ]) {
      const result = tool(name).invoke(state, { lineId: 'NOPE' }, { catalog });
      expect(result.code).toBe('UNKNOWN_ID');
      expect(result.state).toBe(state);
    }
  });
});
