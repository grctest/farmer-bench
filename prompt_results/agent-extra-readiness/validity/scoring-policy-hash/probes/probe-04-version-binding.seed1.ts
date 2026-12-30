/**
 * Fixed-seed (seed 1) version-binding probe for the scoring-policy-hash farmer.
 *
 * Stage 6: show how a scoring-version change alters the sealed binding identity
 * (without editing any source constant), which downstream checks notice it, and
 * which ones do not.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/scoring-policy-hash/probes/probe-04-version-binding.seed1.ts
 */
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  FORCED_LIQUIDATION_HAIRCUTS,
  SCORING_POLICY_HASH,
  SCORING_POLICY_VERSION,
  SOIL_QUALITY_CENTS_PER_ACRE,
  scoreFarmRun,
} from '../../../../../src/farmbench/engine/scoring.ts';
import { createSession, sessionState } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  buildResultProvenance,
  createRunResultRecord,
  createSealedRunResultRecord,
  portableProvenanceFields,
  portableProvenanceHash,
  verifySealedRunResultRecord,
} from '../../../../../src/farmbench/runner/results.ts';
import { verifyPortableSeal } from '../../../../../src/farmbench/validity/production-verifiers.ts';
import {
  evaluateValidityGates,
  type FairnessModelEvidence,
  type ValidityEvidence,
} from '../../../../../src/farmbench/validity/gates.ts';
import { ENGINE_VERSION } from '../../../../../src/farmbench/version.ts';

const seed = '1';
const run = await createRun({ seed, competitors: false });
const openingState = run.state;
const session = createSession(run);
const rawScore = scoreFarmRun(openingState, sessionState(session));
// NavBreakdownSchema omits the `fieldTileNavCents` audit bucket that
// scoreFarmRun emits; strip it (it is not part of navAssetTotalCents) so the
// probe can still exercise the seal. The rejection itself is reported in
// probe-03.
function stripUnschemaBuckets(input: any): any {
  const copy = JSON.parse(JSON.stringify(input));
  for (const nav of [
    copy.opening,
    copy.terminal,
    copy.openingBases?.holding,
    copy.openingBases?.forced,
    copy.terminalBases?.holding,
    copy.terminalBases?.forced,
  ]) {
    if (nav !== undefined && nav !== null) {
      delete nav.fieldTileNavCents;
      if (nav.npcCapacityAdjustmentCents === 0) {
        delete nav.npcCapacityAdjustmentCents;
      }
    }
  }
  return copy;
}
const score = stripUnschemaBuckets(rawScore);

const holdingHaircuts = Object.fromEntries(
  Object.keys(FORCED_LIQUIDATION_HAIRCUTS).map((key) => [key, 1]),
);
const policyObject = (version: string) => ({
  version,
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: 400,
    honeyGradeBookCents: 20_000,
  },
});
const liveHash = canonicalHash(policyObject(SCORING_POLICY_VERSION));
const simulatedNextVersionHash = canonicalHash(policyObject('farmbench-scoring-v5'));

const provenanceInput = (scoringHash: string) => ({
  rulesHash: canonicalHash(run.state.runConfig ?? {}),
  catalogHash: run.catalogHash,
  scoringHash,
  engineBuildHash: ENGINE_VERSION,
  cliRunnerIdentity: `farmbench ${ENGINE_VERSION}`,
  provider: 'scripted',
  modelKey: 'scripted-model',
  modelSettings: { temperature: 0 },
  horizonDays: 365,
  seasonCommitment: 'season-commitment-placeholder',
  bundleHash: 'bundle-hash-placeholder',
});

const liveProvenance = buildResultProvenance(provenanceInput(liveHash));
const nextProvenance = buildResultProvenance(
  provenanceInput(simulatedNextVersionHash),
);

function sealFor(provenance: typeof liveProvenance): {
  readonly sealed: ReturnType<typeof createSealedRunResultRecord>;
  readonly portableHash: string;
} {
  const record = createRunResultRecord(
    {
      provider: 'scripted',
      modelKey: 'scripted-model',
      runId: `probe-version-${seed}`,
      seasonId: 'probe-season',
    },
    score,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    provenance,
  );
  return {
    sealed: createSealedRunResultRecord(record, provenance),
    portableHash: portableProvenanceHash(provenance),
  };
}

const liveSealed = sealFor(liveProvenance);
const nextSealed = sealFor(nextProvenance);

let nextSealedVerify = 'passed';
try {
  verifySealedRunResultRecord(nextSealed.sealed);
} catch (error) {
  nextSealedVerify = `threw: ${error instanceof Error ? error.message : String(error)}`;
}

const baseModel: FairnessModelEvidence = {
  modelKey: 'model-a',
  seedSetHash: 'seed-set-hash',
  startStateHash: 'start-state-hash',
  promptHash: 'prompt-hash',
  rulesHash: 'rules-hash',
  toolsHash: 'tools-hash',
  settingsHash: 'settings-hash',
  inspectionProbability: 0.1,
  stance: 'neutral',
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
};

function v1For(scoringHash: string): ValidityEvidence {
  return {
    v1: {
      committedSeedSetHash: 'seed-set-hash',
      committedRulesHash: 'rules-hash',
      committedScoringHash: scoringHash,
      models: [baseModel],
    },
    stanceSeparability: {
      schemaVersion: 1,
      samples: 2,
      distinctSignatures: 2,
      separabilityPct: 100,
      separable: true,
      featureSpread: {},
      duplicateGroups: [],
    },
  } as ValidityEvidence;
}

const verifiers = {
  recomputeCommittedSeedSetHash: () => 'seed-set-hash',
  recomputeCommittedRulesHash: () => 'rules-hash',
  recomputeCommittedScoringHash: () => SCORING_POLICY_HASH,
  verifyFairness: () => ({
    models: [
      {
        modelKey: 'model-a',
        seedSetHash: 'seed-set-hash',
        inspectionProbability: 0.1,
        stance: 'neutral',
        difficulty: 'standard',
        observability: 'full',
        perturbation: 'baseline',
      },
    ],
  }),
};
const v1Live = evaluateValidityGates(v1For(SCORING_POLICY_HASH), verifiers).find(
  (gate) => gate.id === 'V1',
);
const v1Next = evaluateValidityGates(
  v1For(simulatedNextVersionHash),
  verifiers,
).find((gate) => gate.id === 'V1');

const output = {
  seed,
  policy: {
    version: SCORING_POLICY_VERSION,
    liveHash: SCORING_POLICY_HASH,
    recomputedLiveHash: liveHash,
    liveHashMatches: liveHash === SCORING_POLICY_HASH,
    simulatedNextVersionHash,
    nextVersionDiffers: simulatedNextVersionHash !== liveHash,
  },
  sealing: {
    liveSealedFingerprint: liveSealed.sealed.provenanceFingerprint,
    nextVersionSealedFingerprint: nextSealed.sealed.provenanceFingerprint,
    fingerprintsDiffer:
      liveSealed.sealed.provenanceFingerprint !==
      nextSealed.sealed.provenanceFingerprint,
    nextVersionSealedVerify: nextSealedVerify,
    nextVersionProvenanceScoringHash:
      nextSealed.sealed.provenance.scoringHash,
    legacyRecordVerifiesUnderNewPolicyBecauseLocalCheckOnly:
      nextSealedVerify === 'passed',
  },
  portableSeal: {
    livePortableHash: liveSealed.portableHash,
    nextBuildPortableHash: nextSealed.portableHash,
    portableHashAlwaysUsesLiveScoringHash:
      liveSealed.portableHash === nextSealed.portableHash,
    liveMatches: verifyPortableSeal({
      declaredSeal: liveSealed.portableHash,
      provenance: liveProvenance,
    }).matches,
    simulatedOldBuildDeclaredSeal: canonicalHash({
      ...portableProvenanceFields(liveProvenance),
      scoringHash: simulatedNextVersionHash,
    }),
    simulatedOldBuildDeclaredSealMatches: verifyPortableSeal({
      declaredSeal: canonicalHash({
        ...portableProvenanceFields(liveProvenance),
        scoringHash: simulatedNextVersionHash,
      }),
      provenance: liveProvenance,
    }).matches,
  },
  v1FairnessGate: {
    liveScoringHash: v1Live,
    simulatedNextScoringHash: v1Next,
  },
};

console.log(JSON.stringify(output, null, 2));
