/** V6 evidence: catalog fish authority and fixed-seed persona counterfactual lanes. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  assertProvisionalRegister,
  PROVISIONAL_REGISTER,
} from '../../src/farmbench/catalog/provisional.ts';
import {
  assertSourceRegister,
  findSource,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
} from '../../src/farmbench/catalog/source-register.ts';
import {
  FISH_CENTS_PER_LB,
  fishProvisionalPrice,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  COUNTERFACTUAL_LENS_IDS,
  lensArmState,
  lensCounterfactualSpec,
  V6_PERSONA_LENS_IDS,
  V6_PERSONA_LENSES,
} from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  publishLensCounterfactual,
  runV6PersonaCounterfactuals,
  V6_PERSONA_COUNTERFACTUAL_SEED,
} from '../../src/farmbench/runner/scenario-library.ts';
import { CALIBRATION_BANDS } from '../../src/farmbench/validity/calibration.ts';

// @lat: [[unit#Unit test suite#v6-counterfactual-docs]]
const ROOT = resolve(import.meta.dir, '..', '..');
const FISH_CONSTANT_ID = 'fish-cents-per-lb';

describe('v6 fish catalog authority', () => {
  test('publishes the fish price from the catalog, not the engine fallback', () => {
    expect(() => assertProvisionalRegister(PROVISIONAL_REGISTER)).not.toThrow();
    expect(() => assertSourceRegister(SOURCE_REGISTER)).not.toThrow();
    expect(findSource(SOURCE_REGISTER, FISH_CONSTANT_ID)).not.toBeNull();
    expect(REQUIRED_SOURCE_CONSTANT_IDS).toContain(FISH_CONSTANT_ID);
    expect(
      CALIBRATION_BANDS.some((band) => band.sourceId === FISH_CONSTANT_ID),
    ).toBe(true);
    const price = fishProvisionalPrice();
    expect(price.constantId).toBe(FISH_CONSTANT_ID);
    expect(price.source).toBe('catalog');
    expect(price.centsPerLb).toBe(FISH_CENTS_PER_LB);
  });
});

describe('v6 persona counterfactual lanes', () => {
  test('registers twenty-five distinct lanes outside the published 120-lens set', () => {
    expect(V6_PERSONA_LENSES).toHaveLength(25);
    expect(new Set(V6_PERSONA_LENS_IDS).size).toBe(25);
    for (const id of V6_PERSONA_LENS_IDS) {
      expect(COUNTERFACTUAL_LENS_IDS).not.toContain(id);
      const spec = lensCounterfactualSpec(id);
      expect(spec.seam.length).toBeGreaterThan(0);
      expect(spec.arms[0]).not.toBe(spec.arms[1]);
    }
  });

  test('labels advisory-only lanes as priced proxies', async () => {
    const state = (await createRun({ seed: 'v6-docs' })).state;
    const realLaneIds = new Set([
      'v6-land-enterprise-enrollment-farmer',
      'v6-price-forecast-timing-farmer',
    ]);
    for (const spec of V6_PERSONA_LENSES) {
      const expectedProxy = !realLaneIds.has(spec.id);
      expect(spec.proxy === true).toBe(expectedProxy);
      if (!expectedProxy) {
        expect(spec.steps?.length ?? 0).toBeGreaterThan(0);
        continue;
      }
      const careful = lensArmState(state, spec.id, 'careful');
      const control = lensArmState(state, spec.id, 'control');
      expect(careful).not.toBe(control);
    }
  });

  test('prices every lane on one published profitable seed', async () => {
    const results = await runV6PersonaCounterfactuals();
    expect(results).toHaveLength(25);
    for (const result of results) {
      expect(result.seed).toBe(V6_PERSONA_COUNTERFACTUAL_SEED);
      expect(result.pass).toBe(true);
      expect(result.deltaCents).toBeGreaterThan(0);
      expect(result.carefulHash).not.toBe(result.controlHash);
      expect(result.proxy).toBe(
        lensCounterfactualSpec(result.lens).proxy === true ? true : undefined,
      );
      expect(publishLensCounterfactual(result).proxy).toBe(result.proxy);
    }
  }, 1_200_000);
});

describe('v6 evidence documentation', () => {
  test('links the implemented lanes and catalog authority from the snapshot', () => {
    const snapshot = readFileSync(
      resolve(ROOT, 'latest_plans', 'archive', 'v6-remediation.md'),
      'utf8',
    );
    expect(snapshot).toContain(
      '[[src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES]]',
    );
    expect(snapshot).toContain(
      '[[src/farmbench/runner/scenario-library.ts#runV6PersonaCounterfactuals]]',
    );
    expect(snapshot).toContain(
      '[[src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER]]',
    );
    const changelog = readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8');
    expect(changelog).toContain('v6 evidence wave');
    expect(changelog).toContain('No runtime test results are claimed');
  });
});

expectTypeOf(V6_PERSONA_LENSES).not.toBeAny();
expectTypeOf(V6_PERSONA_LENS_IDS).not.toBeAny();
expectTypeOf(runV6PersonaCounterfactuals).not.toBeAny();
expectTypeOf(fishProvisionalPrice).not.toBeAny();
