/** Acceptance regressions for beneficial-release provisional provenance. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_REGISTER } from '../../src/farmbench/catalog/provisional.ts';
import { SOURCE_REGISTER } from '../../src/farmbench/catalog/source-register.ts';
import {
  activeBeneficialReleaseView,
  beneficialProvenanceId,
  releaseBeneficials,
} from '../../src/farmbench/engine/beneficials.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#midfixes-rest-beneficials]]
const catalog = await loadCatalogBundle();

describe('midfixes-rest: beneficial releases carry provisional provenance', () => {
  test('every published organism maps to a registered provisional source', () => {
    for (const id of [
      'lady_beetle',
      'lacewing',
      'parasitic_wasp',
      'predatory_mite',
    ] as const) {
      const sourceId = beneficialProvenanceId(id);
      expect(
        PROVISIONAL_REGISTER.some((row) => row.constantId === sourceId),
      ).toBe(true);
      expect(SOURCE_REGISTER.some((row) => row.constantId === sourceId)).toBe(
        true,
      );
    }
  });

  test('a released organism resolves its source row and stays observable', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const planted: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: {
            cropId: 'soybean',
          } as FarmState['fields'][number]['cropStand'],
        },
        ...base.fields.slice(1),
      ],
    };
    const clock = { ...planted.clock, day: 100 };
    const result = releaseBeneficials(planted, field.id, 'lady_beetle', clock);
    if (!result.ok) throw new Error(`release failed: ${result.code}`);
    const view = activeBeneficialReleaseView(
      result.state.fields[0] as FarmState['fields'][number],
      clock,
    );
    expect(view).toHaveLength(1);
    expect(view[0]?.enablingTool).toBe('release_beneficials');
    expect(view[0]?.daysRemaining).toBeGreaterThan(0);
    expect(beneficialProvenanceId('lady_beetle')).toBe(
      'beneficial-lady-beetle-release-band',
    );
  });
});
