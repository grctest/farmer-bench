/** Ruleset parity: realism truth present must leave the standard farm truth unchanged. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  checkRulesetParity,
  checkStandardFlagNeutrality,
  REALISM_OWNED_FIELD_KEYS,
  REALISM_OWNED_STATE_KEYS,
  RULESET_PARITY_DEFAULT_TICKS,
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
    expect(result.openingHashIdentical).toBe(true);
    expect(result.hashIdentical).toBe(true);
    expect(result.navIdentical).toBe(true);
    expect(result.pass).toBe(true);
    expect(result.realismHash).not.toBe(result.controlHash);
    expect(result.standardHash).toBe(result.controlHash);
  }, 240_000);

  test('every live state and field key is classified as standard or realism-owned', async () => {
    const run = await createRun({ seed: 'ruleset-parity-classification' });
    const projected = standardParityProjection(run.state);
    // Top-level: classified realism keys are removed, every other key is
    // preserved by reference so an unclassified seam surfaces as a diff.
    const realismStateKeys = new Set<string>(REALISM_OWNED_STATE_KEYS);
    for (const key of Object.keys(run.state)) {
      if (key === 'fields') continue;
      const projectedRecord = projected as unknown as Record<string, unknown>;
      if (realismStateKeys.has(key)) {
        expect(projectedRecord[key]).toBeUndefined();
      } else {
        expect(projectedRecord[key]).toBe(
          (run.state as unknown as Record<string, unknown>)[key],
        );
      }
    }
    for (const key of realismStateKeys) {
      expect(
        (projected as unknown as Record<string, unknown>)[key],
      ).toBeUndefined();
    }
    // Per-field: the same classification over the field keys.
    const realismFieldKeys = new Set<string>(REALISM_OWNED_FIELD_KEYS);
    for (const [index, field] of run.state.fields.entries()) {
      const projectedField = projected.fields[index] as unknown as Record<
        string,
        unknown
      >;
      for (const key of Object.keys(field)) {
        const original = (field as unknown as Record<string, unknown>)[key];
        if (realismFieldKeys.has(key)) {
          expect(projectedField[key]).toBeUndefined();
        } else {
          expect(projectedField[key]).toBe(original);
        }
      }
    }
  }, 120_000);

  test('the default parity window spans several days', () => {
    expect(RULESET_PARITY_DEFAULT_TICKS).toBeGreaterThanOrEqual(16);
  });

  test('rejects a negative tick window', async () => {
    await expect(checkRulesetParity({ ticks: -1 })).rejects.toThrow(RangeError);
  });

  test('explicit spatial flags are hash-neutral and pinned to the single mode', async () => {
    const result = await checkStandardFlagNeutrality({
      seed: 'standard-flag-neutrality',
      ticks: 1,
    });
    expect(result.realismDomainsActive).toBe(true);
    expect(result.configIdentical).toBe(true);
    expect(result.hashIdentical).toBe(true);
    expect(result.flagsHashIdentical).toBe(true);
    expect(result.pass).toBe(true);
    expect(result.finalHash).toBe(result.explicitFinalHash);
    expect(result.finalHash).toBe(result.explicitFlagsHash);
  }, 240_000);

  test('standard flag neutrality rejects a negative tick window', async () => {
    await expect(checkStandardFlagNeutrality({ ticks: -1 })).rejects.toThrow(
      RangeError,
    );
  });
});

expectTypeOf(checkRulesetParity).not.toBeAny();
expectTypeOf(checkStandardFlagNeutrality).not.toBeAny();
expectTypeOf(standardParityProjection).not.toBeAny();
