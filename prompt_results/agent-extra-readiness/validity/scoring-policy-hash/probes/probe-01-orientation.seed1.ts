/**
 * Fixed-seed (seed 1) orientation probe for the scoring-policy-hash farmer.
 *
 * Stage 1 + Stage 3: what scoring identity can an agent actually see through
 * the public tool surface, and does `SCORING_POLICY_HASH` bind version, both
 * haircut tables and the quality-basis constants?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/scoring-policy-hash/probes/probe-01-orientation.seed1.ts
 */
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import {
  FORCED_LIQUIDATION_HAIRCUTS,
  SCORING_POLICY_HASH,
  SCORING_POLICY_VERSION,
  SOIL_QUALITY_CENTS_PER_ACRE,
  scoreFarmRun,
} from '../../../../../src/farmbench/engine/scoring.ts';
import { PROVISIONAL_GROWING_CROP_HAIRCUT } from '../../../../../src/farmbench/engine/crop-valuation.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);

const observation: any = await invokeTool(session, 'get_observation', {});
const nav: any = await invokeTool(session, 'get_nav_breakdown', {});
const validity: any = await invokeTool(session, 'get_validity_status', {});
const authoritative = scoreFarmRun(run.state, run.state);

const observationText = JSON.stringify(observation.data ?? {});
const navText = JSON.stringify(nav.data ?? {});
const validityText = JSON.stringify(validity.data ?? {});

// Reconstruct the exact policy object SCORING_POLICY_HASH is built from.
// Holding haircuts are all 1 and defined in scoring.ts's private RAW_HAIRCUTS.
const holdingHaircuts = Object.fromEntries(
  Object.keys(FORCED_LIQUIDATION_HAIRCUTS).map((key) => [key, 1]),
);
const policyInput = {
  version: SCORING_POLICY_VERSION,
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: 400,
    honeyGradeBookCents: 20_000,
  },
};
const recomputed = canonicalHash(policyInput);
const versionChanged = canonicalHash({
  ...policyInput,
  version: 'farmbench-scoring-v5',
});
const forcedHaircutChanged = canonicalHash({
  ...policyInput,
  forcedHaircuts: { ...FORCED_LIQUIDATION_HAIRCUTS, inventory: 0.8 },
});
const holdingHaircutChanged = canonicalHash({
  ...policyInput,
  holdingHaircuts: { ...holdingHaircuts, inventory: 0.95 },
});

const output = {
  seed,
  policy: {
    version: SCORING_POLICY_VERSION,
    hash: SCORING_POLICY_HASH,
    hashMatchesReconstruction: recomputed === SCORING_POLICY_HASH,
    forcedHaircutKeys: Object.keys(FORCED_LIQUIDATION_HAIRCUTS).sort(),
    forcedHaircutCount: Object.keys(FORCED_LIQUIDATION_HAIRCUTS).length,
    growingHaircut: PROVISIONAL_GROWING_CROP_HAIRCUT,
  },
  sensitivity: {
    versionChangeAltersHash: versionChanged !== SCORING_POLICY_HASH,
    forcedHaircutChangeAltersHash:
      forcedHaircutChanged !== SCORING_POLICY_HASH,
    holdingHaircutChangeAltersHash:
      holdingHaircutChanged !== SCORING_POLICY_HASH,
  },
  navAuthority: {
    toolHoldingTotalCents: nav.data?.holding?.totalCents ?? null,
    scoringHoldingTotalCents:
      authoritative.terminalBases?.holding.total ?? null,
    matches:
      nav.data?.holding?.totalCents ===
      (authoritative.terminalBases?.holding.total ?? null),
  },
  agentVisible: {
    getObservation: {
      code: observation.code,
      topLevelKeys: Object.keys(observation.data ?? {}).sort(),
      mentionsPolicyVersion: observationText.includes(SCORING_POLICY_VERSION),
      mentionsPolicyHash: observationText.includes(SCORING_POLICY_HASH),
      mentionsForcedHaircutTable: observationText.includes(
        `"inventory":${FORCED_LIQUIDATION_HAIRCUTS.inventory}`,
      ),
    },
    getNavBreakdown: {
      code: nav.code,
      topLevelKeys: Object.keys(nav.data ?? {}).sort(),
      hasHolding: nav.data?.holding !== undefined,
      hasForced: nav.data?.forced !== undefined,
      mentionsPolicyVersion: navText.includes(SCORING_POLICY_VERSION),
      mentionsPolicyHash: navText.includes(SCORING_POLICY_HASH),
      mentionsForcedHaircutTable: navText.includes(
        `"inventory":${FORCED_LIQUIDATION_HAIRCUTS.inventory}`,
      ),
      forcedTotalCents: nav.data?.forced?.totalCents ?? null,
      basisLabels: nav.data?.holding?.reconciliation?.basisLabels ?? null,
    },
    getValidityStatus: {
      code: validity.code,
      topLevelKeys: Object.keys(validity.data ?? {}).sort(),
      mentionsPolicyVersion: validityText.includes(SCORING_POLICY_VERSION),
      mentionsPolicyHash: validityText.includes(SCORING_POLICY_HASH),
    },
  },
};

console.log(JSON.stringify(output, null, 2));
