# Seed selection — lens-seed reconciler

审计路径 2: `selectLensCounterfactualSeed` must grade only seeds the artifact marks profitable — now a superseded premise; verify what the code actually does and whether docs agree.

## Intent (lat.md)

`lat.md/validity-evidence.md#Counterfactual lens harness` now says: seed selection tries seeds 2, 3 and 1 and "falls back to seed 3 when none clears the floor; the committed artifact reports all three seeds unprofitable, so seed 3 is a fixed fallback rather than a profitable baseline." `lat.md/agent-readiness.md#Counterfactual lens coverage` and `lat.md/v6-remediation.md#Evidence and counterfactual lanes` were corrected to match.

## Current source

- `src/farmbench/runner/scenario-library.ts:717-718` — `LENS_COUNTERFACTUAL_SEEDS = ['2','3','1']`.
- `src/farmbench/runner/scenario-library.ts:720-721` — `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'` (comment updated to "Fixed published seed used when audited economics leave no profitable seed").
- `src/farmbench/runner/scenario-library.ts:748-756` — `lensSeedProfitable(seed)` recomputes and caches a `Promise<boolean>`.
- `src/farmbench/runner/scenario-library.ts:759-764` — `selectLensCounterfactualSeed()` loops the three seeds and returns the fallback `3` when none is profitable.
- `src/farmbench/runner/scenario-library.ts:794,833` — `runLensCounterfactual` / `runAllLensCounterfactuals` use the selected seed.

## Observed state / rejection codes / score effect

- **committed-artifact:** every one of the 120 `lensCounterfactuals` rows has `seed: "3"`, consistent with the fallback path (all three seeds unprofitable).
- **source-verified:** the code and corrected docs now agree — seed 3 is a fallback, not a profitable baseline. The prompt's check 2 ("grade only profitable seeds") describes the *old* doc claim; on current source grading proceeds on an explicitly unprofitable fallback seed by design.
- **source-verified residual (F-1):** four comments still say "profitable": `:717` "ordered by verified profitability", `:829` "on one profitable seed", `:841` "Published profitable seed reused by the v6 persona lanes; never seed 1", `:844` "on one fixed, published-profitable seed". Behavior is correct; labels are stale.
- Rejection codes: none; a non-profitable seed is not rejected, it triggers the fallback.

## Verdict

**RECONCILED with open F-1 (MEDIUM, comment-only).** Selection behavior is honest and doc-consistent; the remaining gap is stale source comments that mislabel seed 3.

## Fix (proposal only)

Reword `src/farmbench/runner/scenario-library.ts:717,829,841,844` to "candidate seeds tried in order; none currently profitable" / "fixed fallback seed (currently unprofitable)". Keep the selection code unchanged — its behavior is correct. No artifact regeneration.

**Evidence:** source-verified + committed-artifact.
