/** Round-362c agent-2 sweep: catalog provenance (hash + counts) is shown in the AI cockpit. */
import { describe, expect, test } from 'bun:test';
import { catalogProvenanceLine } from '../src/game/catalog-provenance.ts';

describe('catalog provenance line', () => {
  test('joins the shortened hash with the published catalog counts', () => {
    expect(
      catalogProvenanceLine({
        contentHash: 'abcdef0123456789',
        counts: { tools: 20, domains: 5, crops: 3, products: 8, machines: 2 },
      }),
    ).toBe(
      'hash abcdef012345… · 20 tools · 5 domains · 3 crops · 8 products · 2 machines',
    );
  });

  test('returns undefined when nothing is published', () => {
    expect(catalogProvenanceLine(undefined)).toBeUndefined();
    expect(catalogProvenanceLine({})).toBeUndefined();
  });
});
