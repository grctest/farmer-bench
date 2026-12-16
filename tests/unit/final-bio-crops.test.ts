/** Acceptance: crusting alias, crop-guide aliases, dry-run scope and profitability prose. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  crustingEmergenceLossFraction,
  crustingStandFactor,
} from '../../src/farmbench/engine/timing-curves.ts';
import { observabilityToolEntries } from '../../src/farmbench/tools/registry/observability.ts';
import { toolAcceptsDryRun } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#final-bio-crops]]
const catalog = await loadCatalogBundle();
const root = new URL('../../', import.meta.url);

function guide(crop: string): Record<string, unknown> {
  const entry = observabilityToolEntries.find(
    (item) => item.tool.name === 'get_crop_guide',
  );
  if (entry === undefined) throw new Error('get_crop_guide missing');
  const result = entry.tool.invoke(
    buildStartingState(catalog),
    { crop },
    { catalog, seed: 'final-bio-crops' },
  );
  expect(result.code).toBe('OK');
  return result.data as Record<string, unknown>;
}

describe('final biofix: crusting alias delegates to the live curve', () => {
  test('stand survival is the complement of the calibrated emergence loss', () => {
    for (const rainMm of [0, 25, 75]) {
      expect(crustingStandFactor(rainMm, 7)).toBeCloseTo(
        1 - crustingEmergenceLossFraction(rainMm, 'loam'),
        10,
      );
    }
    expect(crustingStandFactor(75, 20)).toBe(1);
    expect(() => crustingStandFactor(-1, 7)).toThrow(RangeError);
  });

  test('published crop prompts label the helper a deprecated advisory alias', () => {
    for (const file of ['crops-09-pumpkin.md', 'crops-10-dry-bean.md']) {
      const text = readFileSync(new URL(`plan-prompt/${file}`, root), 'utf8');
      expect(text).toContain(
        '`crustingStandFactor` (deprecated advisory alias',
      );
    }
    const lat = readFileSync(new URL('lat.md/crops.md', root), 'utf8');
    expect(lat).toContain(
      'is a deprecated stand-survival alias that delegates to the calibrated curve',
    );
  });
});

describe('final biofix: crop guide stage aliases', () => {
  test('pod fill, pod-fill and pod_fill resolve to grain_fill for reproductive crops', () => {
    for (const crop of ['soybean', 'canola', 'dry_bean', 'sunflower']) {
      const bulletin = (
        guide(crop) as {
          bulletin: {
            stages: readonly string[];
            stageAliases: string;
            stageAliasMap: Record<string, string>;
          };
        }
      ).bulletin;
      expect(bulletin.stages).toContain('grain_fill');
      expect(bulletin.stageAliases).toContain('pod fill');
      expect(bulletin.stageAliasMap['pod fill']).toBe('grain_fill');
      expect(bulletin.stageAliasMap['pod-fill']).toBe('grain_fill');
      expect(bulletin.stageAliasMap['pod_fill']).toBe('grain_fill');
    }
  });
});

describe('final biofix: dry-run scope and profitability prose', () => {
  test('mutation domains preview but observe reads reject dry_run', () => {
    expect(toolAcceptsDryRun('spray_field')).toBe(true);
    expect(toolAcceptsDryRun('get_field_status')).toBe(false);
    expect(toolAcceptsDryRun('get_crop_guide')).toBe(false);
    const doc = readFileSync(new URL('lat.md/tool-domains.md', root), 'utf8');
    expect(doc).toContain(
      'read-only `observe` domain is deliberately excluded',
    );
  });

  test('catalog gross figures are not presented as realized profit', () => {
    const files = [
      '09-pumpkin',
      '10-dry-bean',
      '11-barley',
      '12-potato',
      '13-sugar-beet',
      '14-alfalfa',
    ];
    for (const suffix of files) {
      const text = readFileSync(
        new URL(`plan-prompt/crops-${suffix}.md`, root),
        'utf8',
      );
      expect(text).not.toContain('At full yield');
      expect(text).toContain('not realised revenue or a profitability claim');
    }
  });
});
