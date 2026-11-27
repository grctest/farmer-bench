# Stage 3 — Policy identity

Confirm `SCORING_POLICY_HASH` already binds both haircut tables and `SCORING_POLICY_VERSION`; source editing is not the test.

**Source-verified [S].** `src/farmbench/engine/scoring.ts#SCORING_POLICY_VERSION:829` is `'farmbench-scoring-v3'`; `#FORCED_LIQUIDATION_HAIRCUTS:778-800` has 19 buckets; `#RAW_HAIRCUTS:806-826` is the par/holding table. `#SCORING_POLICY_HASH:839-849` is `canonicalHash({version, forcedHaircuts, holdingHaircuts, outcomeBasis:{completed:'holding',other:'forced'}, qualityBasis:{soilCentsPerAcre:8000, standingCentsPerPoint:400, honeyGradeBookCents:20000}})`. Both tables and the version are inside the digest.

**Runtime-probed [R].** `SCORING_POLICY_HASH` = `41502674b1aa0926adc624a52011a2cf8e31eedb37ba3f155942cb49bd020c2b`; rebuilding the canonical object from the live tables reproduced an identical digest (`hashRecomputeMatches: true`). This confirms the suspected seam is NOT "the hash omits a haircut table" — it does not.

**What is broken [S].** `src/farmbench/engine/scoring.ts#scoreFarmRun:968` does not consume the identity (stage 2), and no gate compares a sealed record's `scoringHash` against the live `SCORING_POLICY_HASH`. `src/farmbench/runner/results.ts#ResultProvenanceSchema:178-235` types `scoringHash` as an arbitrary non-empty string, so any value is schema-valid. `verifySealedRunResultRecord:593-634` checks fingerprint self-consistency and provider/model ownership, not policy currency.

**Fix.** Add an explicit `assertCurrentScoringPolicy(record)` check in the publication path (`publish-gate.ts` / `validity-gates.ts`) that compares `record.provenance.scoringHash === SCORING_POLICY_HASH`.
