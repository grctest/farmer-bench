# Findings and fixes — lens-seed reconciler (re-run)

Severity is relative to the audit question: *do the published docs and the authoritative artifact agree about lens seeds, flags, deltas and hashes?* All fixes are **proposals only**; no code, artifact, doc or fixture was edited. Every prior finding was re-verified; most are now fixed.

## Ranked open findings

### F-1 (MEDIUM) — Stale "profitable seed" comments survive in `scenario-library.ts`

`src/farmbench/runner/scenario-library.ts:717` ("ordered by verified profitability"), `:829` ("on one profitable seed"), `:841` ("Published profitable seed reused by the v6 persona lanes; never seed 1"), `:844` ("on one fixed, published-profitable seed") still mislabel seed 3, while the artifact marks all three seeds unprofitable and `selectLensCounterfactualSeed` (`:759-764`) falls back to `3`. Behavior is correct; only labels are wrong. **Evidence: source-verified + committed-artifact.**

**Fix:** reword the four comments to "candidate seeds tried in order; none currently profitable" and "fixed fallback seed for persona/persona lanes (currently unprofitable)". Leave selection logic unchanged.

### F-2 (LOW / observation) — 120 lens rows collapse to 62 distinct terminal-hash pairs

**committed-artifact:** only 40 unique `carefulHash` and 42 unique `controlHash` values across 120 rows; 62 unique pairs. Consistent with the documented proxy policy, but the "120 lenses" headline overstates distinct evidenced terminal states. The prior proposal to publish a `proxy` flag is **implemented** — 7 rows carry `proxy: true` via `publishLensCounterfactual` (`scenario-library.ts:856-876`). **Evidence: committed-artifact + source-verified.**

**Fix:** add one sentence to `lat.md/validity-evidence.md#Counterfactual lens harness` explaining shared proxy seams; do not force distinct hashes with private scoring rules.

## Now fixed since the prior audit (source-verified + committed-artifact)

- **`validity-evidence.md#Counterfactual lens harness`** no longer claims a profitable-seed floor; it now documents the seed-3 fallback and that all seeds are unprofitable. Prior F-1 resolved.
- **`agent-readiness.md`** now says 120 lenses (was 113) and reports seed 3 as −13,077,812c (was a false +1,315,119c); seeds 2–3 "profitable" claims removed. Prior F-2/F-3 resolved.
- **`v6-remediation.md`, `remediation-state.md`, root `README.md`** corrected to all-unprofitable / fallback wording.
- **`scenario-library.ts:720`** comment updated to "Fixed published seed used when audited economics leave no profitable seed." (one of the prior F-2 comments fixed; four remain — see open F-1).
- **Proxy flags published** on the 7 advisory lanes (prior F-4 fix implemented).
- The artifact was **not** regenerated; the corrections were documentation/comment-only.

## What held (do not regress)

- Artifact flags agree with `scoreFarmRun` profit definition (`scoring.ts:997-1003`): all three are correctly `false` against negative profits.
- `pass: metric.delta > 0` (`scenario-library.ts:824`) produces positive deltas on all 120 rows (min 4,946).
- Every published row has `carefulHash != controlHash`; drift checks fail closed (`scripts/check-reference-year.ts`, `validity/counterfactual.ts`, `archive.ts`).
- Publication gates are derived from evidence objects (`validity/gates.ts:190`, `validity/evidence.ts#buildValidityEvidence`) and fail closed on missing verifiers.

## Validation performed

- Seven documents rewritten under `testing-readiness/lens-seed-reconciler/`; no other repo file changed.
- **committed-artifact:** artifact parsed with Python `json.load` (attempts, 120 lens rows, hash/proxy counts), not replayed. **source-verified:** direct reads of `scenario-library.ts`, `scoring.ts`, `validity/` gates/evidence and the cited `lat.md` sections. **runtime-probed:** not achieved — the lens driver imports transitive `bun:` modules and no Bun binary is on `PATH`; no replay result is claimed. No live provider was called.
