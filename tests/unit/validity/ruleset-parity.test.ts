/** Ruleset parity: realism truth present must leave the standard farm truth unchanged. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  checkRulesetParity,
  standardParityProjection,
} from '../../../src/farmbench/validity/performance.ts';

// @lat: [[unit-validity#Validity unit tests#ruleset-parity]]
describe('ruleset parity', () => {
  test('projection removes realism-owned data and leaves the source untouched', async () => {
    const run = await createRun({ seed: 'ruleset-parity-projection' });
    const projected = standardParityProjection(run.state);
    for (const field of projected.fields) {
      expect(field.zones).toBeUndefined();
      expect(field.zoneSoils).toBeUndefined();
      expect(field.gridRef).toBeUndefined();
    }
    expect(
      (projected as typeof projected & { readonly gridQuality?: unknown })
        .gridQuality,
    ).toBeUndefined();
    expect(run.state.fields.some((field) => field.zones !== undefined)).toBe(
      true,
    );
    expect(projected.runConfig).toEqual(run.state.runConfig);
  }, 120_000);

  test('realism data at one seed matches the standard projection in hash and NAV', async () => {
    const result = await checkRulesetParity({
      seed: 'ruleset-parity-check',
      ticks: 1,
    });
    expect(result.realismDomainsActive).toBe(true);
    expect(result.hashIdentical).toBe(true);
    expect(result.navIdentical).toBe(true);
    expect(result.pass).toBe(true);
    expect(result.realismHash).not.toBe(result.controlHash);
    expect(result.standardHash).toBe(result.controlHash);
  }, 240_000);

  test('rejects a negative tick window', async () => {
    await expect(checkRulesetParity({ ticks: -1 })).rejects.toThrow(RangeError);
  });
});

expectTypeOf(checkRulesetParity).not.toBeAny();
expectTypeOf(standardParityProjection).not.toBeAny();
