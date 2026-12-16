/** Acceptance tests for stale land prompt notes and the buy_land provider schema. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#final-assets-land]]
const catalog = await loadCatalogBundle();
const LAND_PROMPTS = [
  'land-01-home-place-40.md',
  'land-02-river-bottom-80.md',
  'land-03-hill-quarter-160.md',
  'land-04-irrigated-120.md',
  'land-05-crp-ready-strip-35.md',
  'land-06-dads-place-240.md',
  'land-07-field-zones.md',
  'land-08-field-rotation-history.md',
] as const;

describe('final assets: land prompt notes match live source', () => {
  test('no land prompt still calls pending renegotiations or notice helpers dead', async () => {
    for (const file of LAND_PROMPTS) {
      const note = await Bun.file(`plan-prompt/${file}`).text();
      expect(note).toContain('stores requests as `pending`');
      expect(note).toContain('live helpers');
      expect(note).not.toContain('stored `accepted|refused`');
      expect(note).not.toContain('advisory helpers with no engine callers');
    }
  });
});

describe('final assets: buy_land schema and alias', () => {
  test('the exported schema requires one id alias and rejects an empty call', () => {
    const tool = findTool('buy_land');
    if (tool === undefined) throw new TypeError('missing buy_land');
    const schema = tool.inputSchema as {
      properties?: Record<string, unknown>;
      allOf?: readonly Record<string, unknown>[];
    };
    expect(schema.properties?.['parcelId']).toBeDefined();
    expect(schema.properties?.['parcel_id']).toBeDefined();
    expect(JSON.stringify(schema.allOf)).toContain('parcel_id');
    expect(validateToolArgs(tool, {}).ok).toBe(false);
    expect(validateToolArgs(tool, { parcel_id: 'crp_ready_strip_35' }).ok).toBe(
      true,
    );
  });

  test('the handler resolves the snake_case id alias', () => {
    const tool = findTool('buy_land');
    if (tool === undefined) throw new TypeError('missing buy_land');
    const state: FarmState = buildStartingState(catalog);
    const result = tool.invoke(
      state,
      { parcel_id: 'crp_ready_strip_35' },
      {
        seed: 'final-assets',
        catalog,
      },
    );
    expect(result.code).not.toBe('UNKNOWN_PARCEL');
    expect(result.state).toBeDefined();
  });
});
