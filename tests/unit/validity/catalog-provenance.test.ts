/** Catalog provenance register projection. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { hashCatalogProvenance } from '../../../src/farmbench/catalog/loader.ts';
import {
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
} from '../../../src/farmbench/catalog/source-register.ts';
import { compareCodeUnits } from '../../../src/farmbench/core/canonical.ts';
import {
  CATALOG_PROVENANCE_ROW_LIMIT,
  type CatalogProvenanceRegister,
  catalogProvenanceConstantIds,
  catalogProvenanceRegister,
  catalogProvenanceTag,
} from '../../../src/farmbench/validity/catalog-provenance.ts';

// @lat: [[unit-validity#Validity unit tests#catalog-provenance]]
describe('catalog provenance register', () => {
  test('reports the loader provenance hash instead of recomputing it', () => {
    const register = catalogProvenanceRegister();
    expect(register.provenanceHash).toBe(hashCatalogProvenance());
    expect(register.provenanceHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('splits every constant into exactly one tag that sums to the total', () => {
    const { counts } = catalogProvenanceRegister();
    expect(
      counts.sourced + counts.decision + counts.provisional + counts.untagged,
    ).toBe(counts.total);
    expect(counts.total).toBe(catalogProvenanceConstantIds().length);
    expect(counts.total).toBeGreaterThanOrEqual(SOURCE_REGISTER.length);
  });

  test('has no default tag: an unregistered constant is untagged', () => {
    expect(catalogProvenanceTag('not-a-registered-constant')).toBe('untagged');
    const { constants } = catalogProvenanceRegister();
    for (const constant of constants) {
      expect(['sourced', 'decision', 'provisional', 'untagged']).toContain(
        constant.tag,
      );
    }
  });

  test('keeps a documented operator row sourced, not provisional', () => {
    expect(catalogProvenanceTag('ames-weather-anchor')).toBe('sourced');
    expect(catalogProvenanceTag('corn-gdd-to-maturity-c-days')).toBe('sourced');
  });

  test('exposes a scoped calibration decision as its own tag', () => {
    const constant = catalogProvenanceRegister().constants.find(
      (row) => row.id === 'soil-ph-optimum',
    );
    expect(constant?.tag).toBe('decision');
    expect(constant?.decision).toBe('accept');
    expect(constant?.decisionExpiresOn).toBe('2027-12-31');
    expect(constant?.registerEntry).toContain('decision accept');
  });

  test('lists constants in code-unit order and truncates honestly', () => {
    const ids = catalogProvenanceConstantIds();
    expect(ids).toEqual([...ids].sort(compareCodeUnits));
    const bounded = catalogProvenanceRegister({ limit: 5 });
    expect(bounded.constants).toHaveLength(5);
    expect(bounded.truncated).toBe(ids.length - 5);
    const full = catalogProvenanceRegister();
    expect(full.truncated).toBe(
      Math.max(0, ids.length - CATALOG_PROVENANCE_ROW_LIMIT),
    );
  });

  test('reports coverage and the provisional gap from the register authorities', () => {
    const register = catalogProvenanceRegister();
    expect(register.coverage.required).toBe(
      REQUIRED_SOURCE_CONSTANT_IDS.length,
    );
    expect(register.coverage.missing).toEqual([]);
    expect(register.coverage.covered).toBe(register.coverage.required);
    expect(register.coverage.coveragePct).toBe(100);
    expect(register.provisionalGaps.length).toBe(register.provisionalGapTotal);
    expect(register.provisionalGaps).toEqual(
      [...register.provisionalGaps].sort(compareCodeUnits),
    );
    expect(register.uncoveredLowConfidence).toEqual([]);
  });

  test('labels the register advisory so it is never read as a passing gate', () => {
    expect(catalogProvenanceRegister().standing).toBe('advisory');
  });
});

expectTypeOf<CatalogProvenanceRegister>().not.toBeAny();
expectTypeOf(catalogProvenanceTag).not.toBeAny();
expectTypeOf(catalogProvenanceRegister).not.toBeAny();
