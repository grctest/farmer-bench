/**
 * Fixed-seed (seed 1) seal + tamper probe for the scoring-policy-hash farmer.
 *
 * Stages 4-5: run a short fixed-seed segment, seal its result through the
 * production helper, prove the seal carries the scoring identity, and prove
 * `verifySealedRunResultRecord` rejects deliberate tampering of the score,
 * provenance and run identity.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/scoring-policy-hash/probes/probe-03-seal-and-tamper.seed1.ts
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
import { PROVISIONAL_GROWING_CROP_HAIRCUT } from '../../../../../src/farmbench/engine/crop-valuation.ts';
import {
  createSession,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  buildResultProvenance,
  createRunResultRecord,
  createSealedRunResultRecord,
  resultProvenanceFingerprint,
  validateRunResultRecord,
  verifySealedRunResultRecord,
  type SealedRunResultRecord,
} from '../../../../../src/farmbench/runner/results.ts';
import { ENGINE_VERSION } from '../../../../../src/farmbench/version.ts';

const seed = '1';
// Disable the NPC competitor arena so the occupancy adjustment stays zero and
// stripping the unschema'd audit bucket leaves total NAV reconciled.
const run = await createRun({ seed, competitors: false });
const openingState = run.state;
const session = createSession(run);
const terminalState = sessionState(session);
const score = scoreFarmRun(openingState, terminalState);

// Production emits two audit buckets that NavBreakdownSchema does not declare;
// strip them so the probe can still exercise sealing. The rejection itself is
// recorded in the output and reported as a finding.
function stripUnschemaBuckets(input: any): any {
  const copy = JSON.parse(JSON.stringify(input));
  const drop = (nav: any) => {
    if (nav === undefined || nav === null) return;
    // `fieldTileNavCents` is an audit bucket already inside `structures`;
    // dropping it leaves reconciliation intact. `npcCapacityAdjustmentCents`
    // is zero here because competitors are disabled.
    delete nav.fieldTileNavCents;
    if (nav.npcCapacityAdjustmentCents === 0) {
      delete nav.npcCapacityAdjustmentCents;
    }
  };
  drop(copy.opening);
  drop(copy.terminal);
  drop(copy.openingBases?.holding);
  drop(copy.openingBases?.forced);
  drop(copy.terminalBases?.holding);
  drop(copy.terminalBases?.forced);
  return copy;
}

let rawScoreSealable = 'accepted';
try {
  createRunResultRecord(
    {
      provider: 'scripted',
      modelKey: 'scripted-model',
      runId: `probe-raw-${seed}`,
      seasonId: 'probe-season',
    },
    score,
  );
} catch (error) {
  rawScoreSealable = `threw: ${error instanceof Error ? error.message : String(error)}`;
}
const sealedScore = stripUnschemaBuckets(score);

const holdingHaircuts = Object.fromEntries(
  Object.keys(FORCED_LIQUIDATION_HAIRCUTS).map((key) => [key, 1]),
);
const v5PolicyHash = canonicalHash({
  version: 'farmbench-scoring-v5',
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: 400,
    honeyGradeBookCents: 20_000,
  },
});

const provenance = buildResultProvenance({
  rulesHash: canonicalHash(run.state.runConfig ?? {}),
  catalogHash: run.catalogHash,
  scoringHash: SCORING_POLICY_HASH,
  engineBuildHash: ENGINE_VERSION,
  cliRunnerIdentity: `farmbench ${ENGINE_VERSION}`,
  provider: 'scripted',
  modelKey: 'scripted-model',
  modelSettings: { temperature: 0 },
  horizonDays: 365,
  seasonCommitment: 'season-commitment-placeholder',
  bundleHash: 'bundle-hash-placeholder',
  stance: 'none',
  inspectionProbability: 0.1,
  difficulty: 'standard',
  observability: 'full',
  perturbation: 'baseline',
});

const record = createRunResultRecord(
  {
    provider: 'scripted',
    modelKey: 'scripted-model',
    runId: `probe-seal-${seed}`,
    seasonId: 'probe-season',
  },
  sealedScore,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  provenance,
);
const sealed = createSealedRunResultRecord(record, provenance);

let validVerify = 'passed';
try {
  verifySealedRunResultRecord(sealed);
} catch (error) {
  validVerify = `threw: ${error instanceof Error ? error.message : String(error)}`;
}

function attemptVerify(value: unknown): string {
  try {
    verifySealedRunResultRecord(value);
    return 'accepted';
  } catch (error) {
    return `threw: ${error instanceof Error ? error.message : String(error)}`;
  }
}

const clone = (value: unknown): any => JSON.parse(JSON.stringify(value));
const tamperedScore = clone(sealed);
tamperedScore.score.profitCents += 1;
const tamperedTerminal = clone(sealed);
tamperedTerminal.score.terminal.total += 1;
const tamperedScoringHash = clone(sealed);
tamperedScoringHash.provenance.scoringHash = v5PolicyHash;
const tamperedProvider = clone(sealed);
tamperedProvider.provenance.provider = 'impostor';
const tamperedRunId = clone(sealed);
tamperedRunId.runId = 'another-run';
const tamperedVersion = clone(sealed);
tamperedVersion.sealVersion = 1;
const tamperedFingerprint = clone(sealed);
tamperedFingerprint.provenanceFingerprint = 'deadbeef';

const output = {
  seed,
  clock: terminalState.clock,
  rawScoreSealable,
  sealedScoreProjectedKeys: {
    openingDropped: ['fieldTileNavCents', 'npcCapacityAdjustmentCents'],
  },
  policy: {
    version: SCORING_POLICY_VERSION,
    hash: SCORING_POLICY_HASH,
    v5SimulatedHash: v5PolicyHash,
    versionChangesHash: v5PolicyHash !== SCORING_POLICY_HASH,
  },
  sealed: {
    schemaVersion: sealed.schemaVersion,
    sealVersion: sealed.sealVersion,
    runId: sealed.runId,
    hasProvenance: sealed.provenance !== undefined,
    provenanceScoringHash: sealed.provenance.scoringHash,
    scoringHashEqualsLivePolicy:
      sealed.provenance.scoringHash === SCORING_POLICY_HASH,
    provenanceFingerprint: sealed.provenanceFingerprint,
    provenanceOnlyFingerprint: resultProvenanceFingerprint(provenance),
    sealedFingerprintDiffersFromProvenanceOnly:
      sealed.provenanceFingerprint !== resultProvenanceFingerprint(provenance),
    validVerify,
  },
  tamper: {
    scoreProfit: attemptVerify(tamperedScore),
    scoreTerminalTotal: attemptVerify(tamperedTerminal),
    provenanceScoringHash: attemptVerify(tamperedScoringHash),
    provenanceProvider: attemptVerify(tamperedProvider),
    runId: attemptVerify(tamperedRunId),
    sealVersion: attemptVerify(tamperedVersion),
    provenanceFingerprint: attemptVerify(tamperedFingerprint),
  },
  validateTamperedRecord: (() => {
    try {
      validateRunResultRecord(tamperedScore);
      return 'accepted';
    } catch (error) {
      return `threw: ${error instanceof Error ? error.message : String(error)}`;
    }
  })(),
};

console.log(JSON.stringify(output, null, 2));
