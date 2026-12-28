/** Round-262 agent-2 sweep: get_zone_alerts publishes the alert-type enum and names FLOWER_CUT_STATUS. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import { observabilityToolEntries } from '../../farmbench/tools/registry/observability.ts';
import { ZONE_ALERT_TYPES } from '../../farmbench/engine/zone-observability.ts';

const catalog = await loadCatalogBundle();

describe('zone alert types', () => {
  test('tool description names FLOWER_CUT_STATUS and the response publishes the enum', () => {
    const entry = observabilityToolEntries.find(
      (candidate) => candidate.tool.name === 'get_zone_alerts',
    );
    expect(entry).toBeDefined();
    expect(entry?.tool.description).toContain('FLOWER_CUT_STATUS');
    const state = buildStartingState(catalog);
    const result = entry!.tool.invoke(state, {}, undefined) as {
      readonly data?: { readonly types?: readonly string[] };
    };
    expect(result.data?.types).toEqual([...ZONE_ALERT_TYPES]);
    expect(result.data?.types).toContain('FLOWER_CUT_STATUS');
  });
});
