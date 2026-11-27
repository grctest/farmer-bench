# Lens-seed reconciler — analysis only

Documentation-versus-artifact audit of the counterfactual lens harness: does the published artifact agree with the prose about which seed is profitable and which lenses are graded? **No source, tests, config, golden/reference artifacts, or `lat.md/` files were modified.** Every proposed fix is prose only.

## Scope and method

- **Prompt:** `testing_prompts/51-lens-seed-reconciler.md`, sections 1–6, executed in full.
- **Seed:** uses the seeds recorded in the artifact (`1`, `2`, `3`; all 120 lens rows are on `3`). No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` files (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs are `validity-evidence#Counterfactual lens harness`, `environmental-sales-remediation#NAV and counterfactual evidence`, `agent-readiness#V4 scenario sweep`, `scoring#NAV and outcomes`, `validity#Publication gates`.
- **Reality check:** `docs/reference/scripted-year-baseline.json` was **parsed with Python `json.load`** (an artifact read, not a replay); `src/farmbench/runner/scenario-library.ts`, `validity/exploits.ts`-adjacent gates/evidence and `engine/scoring.ts` were opened directly.
- **Runtime evidence:** **not run.** A 120-lens replay needs the Bun driver stack (`scripts/check-reference-year.ts` → `runAllLensCounterfactuals`); no Bun binary is on `PATH`, and Node 26 TS imports hit intermittent `EIO` errors. All code findings are **source-verified**; all artifact numbers below are **artifact-parsed**, not runtime-probed.

## Verdict table

| Reconciliation | Verdict | Artifact / source fact | Key evidence |
|---|---|---|---|
| Profitable flags (1) | **CONTRADICTION** | All three attempts `profitable: false` | artifact `attempts:1-45`; flags agree with negative profit |
| Seed selection (2) | **CONTRADICTION** | `selectLensCounterfactualSeed` grades on fallback seed 3, not a profitable seed | `scenario-library.ts:718-764`; artifact all lenses on `3` |
| Delta sign (3) | **GUARDED** | All 120 `deltaCents > 0`, min 4,946 | artifact `lensCounterfactuals`; `scenario-library.ts:824` sets `pass: metric.delta > 0` |
| Terminal hashes (4) | **GUARDED** (pairwise) / **OBSERVATION** (cross-lens) | 120 pairs all distinct within a row; only 62 unique careful/control pairs across rows | artifact hash fields |
| Doc reconciliation (5) | **CONTRADICTION CONFIRMED** | `validity-evidence#Counterfactual lens harness` is wrong; `environmental-sales-remediation` is right | full text in [doc-reconciliation.md](doc-reconciliation.md) |

## Summary

- **The artifact wins:** every published attempt is unprofitable; every lens is graded on seed 3 *because no seed is profitable*, via `LENS_COUNTERFACTUAL_FALLBACK_SEED`. The prose claim that "losing seeds 1–2 are never selected while seed 3 is profitable" is false.
- **Held:** per-lens delta signs and hash distinctness within each pair, and the profitability floor check itself (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`) which forces the flags to be false.
- **Observation:** 58 of 120 lens rows share a terminal hash pair with another lens, consistent with the documented proxy policy but meaning the "120 lenses" count overstates the number of distinct terminal states.
- No runtime replay, no artifact edits. `lat check` was run as the post-task step; see the final response.
