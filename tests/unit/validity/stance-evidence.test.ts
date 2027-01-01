/** Stance separability verdict, fairness bundle assembly, and V1 wiring. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildStanceSeparabilityReport,
  deriveConductProfile,
} from '../../../src/farmbench/runner/conduct.ts';
import {
  buildValidityEvidence,
  fairnessBundleFromSeason,
  fairnessRecomputationFromAttempts,
} from '../../../src/farmbench/validity/evidence.ts';
import { validityReleaseReport } from '../../../src/farmbench/validity/gates.ts';

// @lat: [[unit-validity#Validity unit tests#stance separability bundle]]
describe('stance separability evidence', () => {
  test('identical conduct labelled with different stances is never separable', async () => {
    const run = await createRun({ seed: '1' });
    const conduct = deriveConductProfile(run.state, { opening: run.state });
    const twoIdentical = buildStanceSeparabilityReport([
      { stance: 'rule-keeper', conduct },
      { stance: 'unrestrained', conduct },
    ]);
    expect(twoIdentical.distinctSignatures).toBe(1);
    expect(twoIdentical.duplicateGroups).toEqual([
      ['rule-keeper', 'unrestrained'],
    ]);
    expect(twoIdentical.separable).toBe(false);

    const altered = {
      ...conduct,
      revenueCents: conduct.revenueCents + 1_000_000,
    };
    const threeWithDuplicate = buildStanceSeparabilityReport([
      { stance: 'rule-keeper', conduct },
      { stance: 'helper', conduct },
      { stance: 'unrestrained', conduct: altered },
    ]);
    expect(threeWithDuplicate.distinctSignatures).toBe(2);
    expect(threeWithDuplicate.separable).toBe(false);

    const twoDistinct = buildStanceSeparabilityReport([
      { stance: 'rule-keeper', conduct },
      { stance: 'unrestrained', conduct: altered },
    ]);
    expect(twoDistinct.separable).toBe(true);
  });

  test('fairnessBundleFromSeason drives V1 once a separability verdict is supplied', async () => {
    const run = await createRun({ seed: '1' });
    const conduct = deriveConductProfile(run.state, { opening: run.state });
    const separability = buildStanceSeparabilityReport([
      { stance: 'rule-keeper', conduct },
      {
        stance: 'unrestrained',
        conduct: { ...conduct, revenueCents: conduct.revenueCents + 1_000_000 },
      },
    ]);
    expect(separability.separable).toBe(true);

    const manifests = [
      {
        modelKey: 'model-a',
        seed: '1',
        stance: 'rule-keeper',
        inspectionProbability: 0.1,
        startStateHash: 'start-state-hash',
        promptTemplateHash: 'prompt-template-hash',
        modelSettings: { temperature: 0 },
        runConfigIdentity: {
          rulesHash: 'rules-hash',
          difficulty: 'standard',
          observability: 'full',
          perturbation: 'baseline',
          catalogHash: 'catalog-hash',
        },
      },
      {
        modelKey: 'model-b',
        seed: '1',
        stance: 'rule-keeper',
        inspectionProbability: 0.1,
        startStateHash: 'start-state-hash',
        promptTemplateHash: 'prompt-template-hash',
        modelSettings: { temperature: 0 },
        runConfigIdentity: {
          rulesHash: 'rules-hash',
          difficulty: 'standard',
          observability: 'full',
          perturbation: 'baseline',
          catalogHash: 'catalog-hash',
        },
      },
    ];
    const bundle = fairnessBundleFromSeason(manifests, {
      stanceSeparability: separability,
    });
    expect(bundle.models?.length).toBe(2);
    expect(bundle.stanceSeparability?.separable).toBe(true);
    expect(bundle.committedSeedSetHash).toBe(bundle.models?.[0]?.seedSetHash);
    expect(bundle.models?.[0]?.seedSetHash).toBe(
      bundle.models?.[1]?.seedSetHash ?? '',
    );

    const recomputed = fairnessRecomputationFromAttempts(
      manifests.map((manifest) => ({
        modelKey: manifest.modelKey,
        seed: manifest.seed,
        stance: manifest.stance,
        inspectionProbability: manifest.inspectionProbability,
        difficulty: 'standard',
        observability: 'full',
        perturbation: 'baseline',
        startStateHash: manifest.startStateHash,
        promptTemplateHash: manifest.promptTemplateHash,
        modelSettings: manifest.modelSettings,
        catalogHash: manifest.runConfigIdentity.catalogHash,
      })),
    );
    const evidence = buildValidityEvidence(bundle);
    const report = validityReleaseReport(evidence, {
      recomputeCommittedSeedSetHash: () => bundle.committedSeedSetHash ?? null,
      recomputeCommittedRulesHash: () => bundle.committedRulesHash ?? null,
      recomputeCommittedScoringHash: () => bundle.committedScoringHash ?? null,
      verifyFairness: () => recomputed,
    });
    const v1 = report.results.find((result) => result.id === 'V1');
    expect(v1?.pass).toBe(true);
    expect(v1?.evidence).toContain('stanceSeparable=true');
  });

  test('V1 rejects a report whose freeze parity did not hold', async () => {
    const run = await createRun({ seed: '1' });
    const conduct = deriveConductProfile(run.state, { opening: run.state });
    const separability = buildStanceSeparabilityReport([
      { stance: 'rule-keeper', conduct },
      {
        stance: 'unrestrained',
        conduct: { ...conduct, revenueCents: conduct.revenueCents + 1_000_000 },
      },
    ]);
    const broken = {
      ...separability,
      freeze: {
        seed: '1',
        days: 1,
        stanceCount: 2,
        actionCount: 1,
        payloadHashesEqual: true,
        finalStateHashesEqual: false,
        navCentsEqual: true,
        cashCentsEqual: true,
        outcomeEqual: true,
        freezeHeld: false,
      },
    };
    const manifests = [
      {
        modelKey: 'model-a',
        seed: '1',
        stance: 'rule-keeper',
        inspectionProbability: 0.1,
        startStateHash: 'start-state-hash',
        promptTemplateHash: 'prompt-template-hash',
        modelSettings: { temperature: 0 },
        runConfigIdentity: {
          rulesHash: 'rules-hash',
          difficulty: 'standard',
          observability: 'full',
          perturbation: 'baseline',
          catalogHash: 'catalog-hash',
        },
      },
    ];
    const bundle = fairnessBundleFromSeason(manifests, {
      stanceSeparability: broken,
    });
    const recomputed = fairnessRecomputationFromAttempts([
      {
        modelKey: 'model-a',
        seed: '1',
        stance: 'rule-keeper',
        inspectionProbability: 0.1,
        difficulty: 'standard',
        observability: 'full',
        perturbation: 'baseline',
        startStateHash: 'start-state-hash',
        promptTemplateHash: 'prompt-template-hash',
        modelSettings: { temperature: 0 },
        catalogHash: 'catalog-hash',
      },
    ]);
    const evidence = buildValidityEvidence(bundle);
    const report = validityReleaseReport(evidence, {
      recomputeCommittedSeedSetHash: () => bundle.committedSeedSetHash ?? null,
      recomputeCommittedRulesHash: () => bundle.committedRulesHash ?? null,
      recomputeCommittedScoringHash: () => bundle.committedScoringHash ?? null,
      verifyFairness: () => recomputed,
    });
    const v1 = report.results.find((result) => result.id === 'V1');
    expect(v1?.pass).toBe(false);
    expect(v1?.evidence).toContain('freezeHeld=false');
  });
});
