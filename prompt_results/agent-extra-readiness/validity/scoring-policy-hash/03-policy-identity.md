# Stage 3 - Policy identity

Does `SCORING_POLICY_HASH` already bind both haircut tables and
`SCORING_POLICY_VERSION`, and does anything consume it?

## The definition

`src/farmbench/engine/scoring.ts` 1110-1132:

```ts
export const SCORING_POLICY_VERSION = 'farmbench-scoring-v3';

export const SCORING_POLICY_HASH = canonicalHash({
  version: SCORING_POLICY_VERSION,
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts: RAW_HAIRCUTS,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: STANDING_CENTS_PER_POINT,
    honeyGradeBookCents: HONEY_GRADE_BOOK_CENTS,
  },
});
```

`canonicalHash` (`src/farmbench/core/canonical.ts` 54-70) prefixes
`farmbench-canonical-json-v1\0` and SHA-256 hashes the canonical JSON, so key
order and locale cannot change the digest.

## What is inside

| Input | Defined at | Consumed by scoring |
|---|---|---|
| `SCORING_POLICY_VERSION` | scoring.ts:1111 | no (only the hash) |
| `FORCED_LIQUIDATION_HAIRCUTS` | scoring.ts:1054-1080 | yes: `forcedLiquidationBreakdown` (1370-1376), `terminalNavAssessment` (1657-1679), `forcedWindowDeadline` (1863-1866) |
| `RAW_HAIRCUTS` | scoring.ts:1086-1108 | yes: `computeNav` (1032-1038) |
| `outcomeBasis` | scoring.ts:1126 | **no reader anywhere** |
| `SOIL_QUALITY_CENTS_PER_ACRE` | scoring.ts:406 | yes: `environmentalQualityBreakdown` (625) |
| `STANDING_CENTS_PER_POINT` | scoring.ts:414 | yes: 651, 659 |
| `HONEY_GRADE_BOOK_CENTS` | scoring.ts:416 | yes: 667 |

The `FORCED_LIQUIDATION_HAIRCUTS` table is complete for the `NavHaircutBucket`
union because `RAW_HAIRCUTS` is typed `Record<NavHaircutBucket, number>` and the
union is `keyof typeof FORCED_LIQUIDATION_HAIRCUTS`, so adding a bucket to one
table is a type error until the other matches.

## What is outside but changes the score

- `RESIDUE_NAV_PASS_CREDIT_CENTS` (557), `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`
  (559), `RESIDUE_NAV_BUCKET_CAP_CENTS` (561) - read by
  `environmentalQualityBreakdown`.
- `LIQUIDATION_WINDOW_DAYS` (1588) and `DEFERRED_SALE_SETTLEMENT_RISK_PCT`
  (1591) - drive `terminalSettlementPayout` (1702-1759), which
  `src/farmbench/season/attempt.ts#terminalSettlementPosting` consumes on the
  forced basis.
- `SOIL_N_REFERENCE_KG_HA` / `SOIL_P_REFERENCE_KG_HA` / `SOIL_K_REFERENCE_KG_HA`
  (408-410) and `NEUTRAL_STANDING_POINTS` (412) - soil/standing buckets.
- `WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (346).
- `src/farmbench/engine/competitor-arena.ts#NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`,
  consumed at scoring.ts:1264 in `npcCapacityNavAdjustmentCents`.
- `src/farmbench/engine/crop-valuation.ts#PROVISIONAL_HARVEST_COST_RATE` (10),
  consumed by `src/farmbench/engine/crop-zones.ts` (471) and
  `src/farmbench/engine/crop-completion.ts` (1170) to derive net crop price,
  which feeds zone and field crop valuation in NAV.
- `PROVISIONAL_GROWING_CROP_HAIRCUT` (crop-valuation.ts:18) - see SP-14.

## Live callers of the hash

1. `src/farmbench/runner/results.ts#portableProvenanceFields` (691-715, line
   712) - hashed into the portable seal.
2. `src/farmbench/season/attempt.ts#attemptRunConfigIdentity` (84-112, line
   110) - stored on every attempt manifest; resume compares it
   (`src/farmbench/season/orchestration.ts` 249-262).
3. `src/farmbench/season/attempt.ts#buildAttemptProvenance` (368-425, line
   382) - sealed into every publication card.
4. `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
   (120, 147) - `recomputeCommittedScoringHash` for V1.

So the hash is live. The question is what the callers prove.

## What works

- Both haircut tables and the version are in the digest, so editing a haircut
  changes `SCORING_POLICY_HASH` (the hash is computed at module load from the
  table).
- A resumed season refuses a changed `scoringHash`
  (`orchestration.ts` 256-261), which is a real blocking behavior.
- `portableProvenanceHash` always stamps the live hash, so the portable seal
  is anchored to the current policy.

## What is broken or missing

- **SP-05 (Medium)**: the hash covers a subset, while `lat.md/architecture.md`
  (line 41) says it pins "every score-affecting policy input" and
  `lat.md/provenance-integrity.md` (line 15) says "any policy edit invalidates
  provenance". Neither is true for the constants listed above.
- **SP-04 (Medium)**: `outcomeBasis` is stored but never read; the basis rule
  lives as literals in `scoreFarmRun` and five other sites.
- **SP-14 (Low)**: `FORCED_LIQUIDATION_HAIRCUTS.growing` is
  `PROVISIONAL_GROWING_CROP_HAIRCUT` imported from `crop-valuation.ts`. The
  comment there claims scoring owns the value and this is only a legacy alias,
  but the dependency points the other way. Editing the "alias" changes the
  scored liquidation basis.
- `SCORING_POLICY_VERSION` has no reader outside the hash, so no report or
  tool can say which named policy a digest represents.

## Fixes

1. Define one exported `SCORING_POLICY_INPUTS` object holding every
   score-affecting constant (including the ones above), and compute
   `SCORING_POLICY_HASH = canonicalHash({ version, ...SCORING_POLICY_INPUTS })`.
   That makes the documented claim true by construction.
2. Use the same object at runtime for the basis rule (`SP-04` fix), so hash and
   behavior cannot diverge.
3. Move `PROVISIONAL_GROWING_CROP_HAIRCUT` into the scoring policy and import
   it into `crop-valuation.ts` as the alias (or delete the alias and update its
   importers).
4. Add a guard that fails when a new exported numeric constant in
   `engine/scoring.ts` (or the pricing modules it calls) is not in the policy
   object.
