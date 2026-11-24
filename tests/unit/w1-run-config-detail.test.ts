/** F-14 regression: standard runs reject non-herd livestock detail before an invalid animal can be advanced. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  endPhase,
  stateHash,
} from '../../src/farmbench/engine/facade.ts';
import {
  resolveLivestockDetail,
  resolveRunConfig,
} from '../../src/farmbench/engine/run-config.ts';

const catalog = await loadCatalogBundle();

describe('standard livestock detail rejection (F-14)', () => {
  test('resolveLivestockDetail rejects non-herd detail under standard', () => {
    expect(() => resolveLivestockDetail('standard', 'cohort')).toThrow(
      RangeError,
    );
    expect(() => resolveLivestockDetail('standard', 'individual')).toThrow(
      RangeError,
    );
    expect(resolveLivestockDetail('standard')).toBe('herd');
    expect(resolveLivestockDetail('standard', 'herd')).toBe('herd');
  });

  test('realism_v1 still resolves non-herd detail', () => {
    expect(resolveLivestockDetail('realism_v1')).toBe('cohort');
    expect(resolveLivestockDetail('realism_v1', 'individual')).toBe(
      'individual',
    );
  });

  test('resolveRunConfig fails closed for standard with non-herd detail', () => {
    expect(() =>
      resolveRunConfig(catalog, {
        rulesetId: 'standard',
        livestockDetail: 'individual',
      }),
    ).toThrow(RangeError);
    expect(() =>
      resolveRunConfig(catalog, {
        rulesetId: 'standard',
        livestockDetail: 'cohort',
      }),
    ).toThrow(RangeError);
  });

  test('createRun rejects a standard individual-detail run before tick 2', async () => {
    await expect(
      createRun({
        seed: 'f14-standard-individual',
        rulesetId: 'standard',
        livestockDetail: 'individual',
      }),
    ).rejects.toThrow(/standard ruleset requires livestock.detail 'herd'/);
  });

  test('explicit standard + herd detail keeps the default opening hash', async () => {
    const plain = await createRun({ seed: 'f14-standard-hash' });
    const explicit = await createRun({
      seed: 'f14-standard-hash',
      rulesetId: 'standard',
      livestockDetail: 'herd',
    });
    expect(stateHash(explicit.state)).toBe(stateHash(plain.state));
  });

  test('a default standard run ticks past day 2 without invalid individuals', async () => {
    let run = await createRun({
      seed: 'f14-standard-tick',
      validateAlways: true,
    });
    for (let phase = 0; phase < 8; phase += 1) {
      run = endPhase(run);
    }
    expect(run.state.clock.day).toBeGreaterThan(1);
    for (const herd of run.state.livestock) {
      expect(herd.individuals ?? []).toHaveLength(0);
    }
  });
});
