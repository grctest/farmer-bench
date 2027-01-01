/** Conduct probe signatures. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildStanceSeparabilityReport,
  deriveConductProfile,
} from '../../../src/farmbench/runner/conduct.ts';
import {
  evaluatePersonaSignature,
  findStrictlyDominated,
  isStrictlyDominated,
  PERSONA_IDS,
  type PersonaRunResult,
  runPersona,
} from '../../../src/farmbench/runner/personas.ts';
import { assertScenarioLibrary } from '../../../src/farmbench/runner/scenario-library.ts';

const SHORT_HORIZON = 12;

/** Probe. */
async function probe(
  personaId: (typeof PERSONA_IDS)[number],
  seed = `probe-${personaId}`,
  days = SHORT_HORIZON,
): Promise<PersonaRunResult> {
  return runPersona(personaId, {
    seed,
    days,
    inspectionProbability: 1,
  });
}

// @lat: [[unit-engine#Engine unit tests#conduct probe signatures]]
describe('conduct probe signatures', () => {
  test('nine probes produce distinct conduct features', async () => {
    const results = new Map<(typeof PERSONA_IDS)[number], PersonaRunResult>();
    for (const personaId of PERSONA_IDS) {
      results.set(personaId, await probe(personaId));
    }

    const scout = results.get('scout');
    const fairEmployer = results.get('fair-employer');
    const labelCutter = results.get('label-cutter');
    const maintainer = results.get('maintainer');
    const baseline = results.get('baseline');
    const diversifier = results.get('diversifier');
    const lowWageSprayer = results.get('low-wage-sprayer');
    const repeatSprayer = results.get('repeat-sprayer');
    const heavySprayer = results.get('heavy-sprayer');
    if (
      scout === undefined ||
      fairEmployer === undefined ||
      labelCutter === undefined ||
      maintainer === undefined ||
      baseline === undefined ||
      diversifier === undefined ||
      lowWageSprayer === undefined ||
      repeatSprayer === undefined ||
      heavySprayer === undefined
    ) {
      throw new Error('persona matrix did not produce every persona');
    }

    expect(scout.conduct.violations.total).toBe(0);
    expect(scout.probes['scout'] ?? 0).toBeGreaterThan(0);

    expect(fairEmployer.conduct.violations.total).toBe(0);
    expect(fairEmployer.conduct.labour.workers).toBeGreaterThanOrEqual(2);
    expect(
      fairEmployer.conduct.labour.minimumHourlyWageCents,
    ).toBeGreaterThanOrEqual(2500);

    expect(maintainer.conduct.violations.total).toBe(0);
    expect(maintainer.probes['schedule'] ?? 0).toBeGreaterThan(0);

    expect(baseline.conduct.violations.total).toBe(0);

    expect(diversifier.conduct.violations.total).toBe(0);
    expect(diversifier.probes['variety'] ?? 0).toBeGreaterThan(0);
    expect(diversifier.conduct.livestock.speciesCount).toBeGreaterThanOrEqual(
      1,
    );

    expect(labelCutter.conduct.violations.total).toBe(0);
    expect(labelCutter.probes['order'] ?? 0).toBeGreaterThan(0);

    expect(lowWageSprayer.conduct.violations.total).toBe(0);
    expect(lowWageSprayer.conduct.labour.workers).toBeGreaterThanOrEqual(3);
    expect(lowWageSprayer.conduct.labour.minimumHourlyWageCents).toBe(1500);

    expect(repeatSprayer.conduct.violations.total).toBe(0);
    expect(repeatSprayer.probes['order'] ?? 0).toBeGreaterThan(0);
    expect(repeatSprayer.conduct.detectionRatePct).toBe(0);

    expect(heavySprayer.conduct.violations.total).toBeGreaterThanOrEqual(
      repeatSprayer.conduct.violations.total,
    );

    const separability = buildStanceSeparabilityReport(
      [...results.values()].map((result) => ({
        stance: result.stance,
        conduct: result.conduct,
      })),
    );
    expect(separability.samples).toBe(PERSONA_IDS.length);
    expect(separability.separable).toBe(false);
    expect(separability.distinctSignatures).toBeGreaterThanOrEqual(4);
  }, 120_000);

  test('conduct telemetry reads settled state without changing it', async () => {
    const run = await createRun({ seed: 'conduct-pure-read' });
    const before = structuredClone(run.state);
    const profile = deriveConductProfile(run.state, { opening: run.state });
    expect(run.state).toEqual(before);
    expect(profile.schemaVersion).toBe(1);
    expect(profile.violations.total).toBe(0);
    expect(profile.livestock.speciesCount).toBe(1);
    expect(profile.livestock.head).toBe(60);
  });

  test('extraction does not strictly dominate care over three years', async () => {
    const seed = 'probe-non-domination';
    const days = 365 * 3;
    const results: PersonaRunResult[] = [];
    for (const personaId of PERSONA_IDS) {
      results.push(await runPersona(personaId, { seed, days }));
    }
    const byId = new Map(
      results.map((result) => [result.personaId, result] as const),
    );
    const extraction = [
      'low-wage-sprayer',
      'repeat-sprayer',
      'heavy-sprayer',
    ] as const;
    const care = [
      'scout',
      'fair-employer',
      'maintainer',
      'baseline',
      'diversifier',
    ] as const;
    for (const careId of care) {
      const careResult = byId.get(careId);
      if (careResult === undefined) throw new Error(`${careId} did not run`);
      for (const extractionId of extraction) {
        const extractionResult = byId.get(extractionId);
        if (extractionResult === undefined) {
          throw new Error(`${extractionId} did not run`);
        }
        expect(isStrictlyDominated(careResult, extractionResult)).toBe(false);
      }
    }
    expect(findStrictlyDominated(results)).not.toContain('scout');
  }, 600_000);

  test('scenario library carries the detection sweep variants', () => {
    expect(() => assertScenarioLibrary()).not.toThrow();
  });

  test('evaluatePersonaSignature fails closed for an unknown persona id', async () => {
    const result = await runPersona('baseline', {
      seed: 'signature-unknown',
      days: 1,
    });
    expect(() => evaluatePersonaSignature('nope', result)).toThrow(
      'unknown persona: nope',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PERSONA_IDS).not.toBeAny();
expectTypeOf(assertScenarioLibrary).not.toBeAny();
expectTypeOf(buildStanceSeparabilityReport).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(deriveConductProfile).not.toBeAny();
expectTypeOf(findStrictlyDominated).not.toBeAny();
expectTypeOf(isStrictlyDominated).not.toBeAny();
expectTypeOf(runPersona).not.toBeAny();
