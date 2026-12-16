import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { findTool, listTools } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#tool-discovery]]
const catalog = await loadCatalogBundle();

const DISCOVERY_TOOLS = [
  'get_spot_quote',
  'get_futures_curve',
  'get_option_contracts',
  'get_market_channels',
  'get_quality_schedule',
  'get_cull_quote',
  'get_auction_quote',
  'get_lot_provenance',
  'get_futures_positions',
  'get_contract_terms',
  'get_contract_settlement',
  'get_residue_status',
  'get_disease_risk',
  'get_disaster_aid_status',
  'get_spatial_exposure',
  'set_field_microclimate',
  'get_field_harvest_outlook',
  'assess_hive_siting',
] as const;

describe('tool discovery registry', () => {
  test('all discovery tools are registered exactly once', () => {
    const names = listTools().map((tool) => tool.name);
    for (const name of DISCOVERY_TOOLS) {
      expect(names.filter((candidate) => candidate === name)).toHaveLength(1);
      expect(findTool(name)).toBeDefined();
    }
  });

  test('discovery tools are read-only and phase-agnostic', () => {
    for (const name of DISCOVERY_TOOLS) {
      const tool = findTool(name);
      expect(tool).toBeDefined();
      if (tool === undefined) continue;
      expect(tool.readOnly === true || name === 'set_field_microclimate').toBe(
        true,
      );
      expect(['*', 'M/A/E']).toContain(tool.phase);
    }
  });

  test('read-only quote tools do not mutate state', () => {
    const state = buildStartingState(catalog);
    const before = JSON.stringify(state);
    for (const name of DISCOVERY_TOOLS) {
      const tool = findTool(name);
      if (tool === undefined || name === 'set_field_microclimate') continue;
      const result = tool.invoke(state, {});
      expect(result.state).toBe(state);
    }
    expect(JSON.stringify(state)).toBe(before);
  });
});
