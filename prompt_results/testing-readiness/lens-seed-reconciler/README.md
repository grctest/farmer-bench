# Lens-seed reconciler — analysis only (re-run against current source)

Re-run of `testing_prompts/51-lens-seed-reconciler.md` sections 1–6 against the **current** tree. Question: do the published docs and the authoritative artifact agree on lens seeds, flags, deltas and hashes? **No source, tests, config, golden/reference artifacts, prompts, or `lat.md/` files were modified.** Fixes are proposals only.

## Scope and method

- **Seeds:** those recorded in the artifact (`1`, `2`, `3`; all 120 lens rows use `3`). No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs `validity-evidence#Counterfactual lens harness`, `environmental-sales-remediation#NAV and counterfactual evidence`, `agent-readiness#V4 scenario sweep`, `scoring#NAV and outcomes`, `validity#Publication gates`.
- **Evidence labels:** **source-verified** = direct read; **committed-artifact** = `docs/reference/scripted-year-baseline.json` parsed with `json.load`; **runtime-probed** = full 120-lens replay (not possible here — see below).
- **Guardrails:** home life / succession out of scope; no guard weakened, no golden/artifact edited.

## Verdict table

| Reconciliation | Verdict | Current fact | Evidence |
|---|---|---|---|
| Profitable flags (1) | **RECONCILED** | All 3 attempts `profitable: false`; flags match recomputed profit | artifact; `scoring.ts:997-1003` |
| Seed selection (2) | **RECONCILED (premise obsolete)** | `selectLensCounterfactualSeed` falls back to seed 3 because none is profitable; code and docs now agree | `scenario-library.ts:717-764`; `validity-evidence.md:15-17` |
| Delta sign (3) | **GUARDED** | All 120 `deltaCents > 0`, min 4,946 | artifact; `scenario-library.ts:824` |
| Terminal hashes (4) | **GUARDED / OBSERVATION** | 120 pairwise-distinct rows, but only 62 distinct pairs | artifact; `publishLensCounterfactual` proxy flag |
| Doc reconciliation (5) | **RESOLVED** | Previously-wrong docs now corrected; stale source comments remain (F-1) | `lat.md` reads |

## Summary — the docs were fixed since the prior audit

- **committed-artifact:** attempt profits −20,105,289 (seed 1), −26,548,381 (seed 2), −13,077,812 (seed 3), all `profitable: false`; 120 lens rows, all on seed 3, all positive deltas (min 4,946), all pairwise hashes distinct.
- **Now-fixed doc claims:** `validity-evidence.md#Counterfactual lens harness` now states the seed-3 fallback and that no seed is profitable; `agent-readiness.md` changed 113 → 120 lenses and replaced the false "+1,315,119 cents seed 3" with −13,077,812; `v6-remediation.md`, `remediation-state.md` and root `README.md` were corrected likewise. The artifact was **not** regenerated.
- **Still open:** four stale source comments in `scenario-library.ts` still call the seeds "profitable"; and 120 lens rows collapse to 62 distinct hash pairs (proxy policy now disclosed via `proxy` flags on 7 rows).
- Full replay was not executed: `scripts/check-reference-year.ts` and the lens driver pull in transitive `bun:` imports that Node 26 cannot load, and no Bun binary is on `PATH`. All numbers here are **committed-artifact**, not runtime-probed.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and exact fixes.
