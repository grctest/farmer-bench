# Findings and fixes — documentation-state reconciliation (analysis only)

Severity-ranked from current source on 2026-11-28. No repository file was edited; each fix is a proposed documentation edit or a pointer to a gate owner, never a loosened gate or deleted test.

| ID | Severity | Status | Finding |
|---|---|---|---|
| D-01 | High | **RESOLVED** | V10 claim now matches `evaluateValidityGates`; no longer reproduces. |
| D-02 | High | **RESOLVED** | `persistScoredRun` is now documented in `lat.md/remediation-state.md`; no longer reproduces. |
| D-03 | Medium | Open | `lat.md/testing-readiness.md:5,9` still inventories audit folders and prompt counts inside the graph. |
| D-04 | Info | Open by design | `README.md` caveats are accurate; preserve. |
| D-05 | Critical (gate) | Open | Function-size gate red: 12 functions > 800 lines (max 1,193). |
| D-06 | Critical (gate) | Re-framed | File-size gate red: 12 baselined source files grew; the prior "audit evidence counted" sub-cause is fixed. |

## Previously reported, now fixed

- **D-01** — `lat.md/design-decisions.md:57` now says V1–V9 always, V10 only with ranked-sample evidence, and that omitting V10 removes the check rather than failing it. Exact match to `validity/gates.ts:190-236`. [source-verified]
- **D-02** — `lat.md/remediation-state.md:19,21` now documents `#persistScoredRun`, the four artifacts, and "side-effect only — a storage failure cannot change the CLI exit status". [source-verified]
- **D-06 sub-cause** — `scripts/check-file-length.ts:24` now lists `prompt_results/` in `AUDIT_OUTPUT_PREFIXES`, so audit evidence is no longer counted as source. [source-verified]

## D-03 — Medium — audit artifacts in the graph

**Evidence [source-verified].** `lat.md/testing-readiness.md:5` cites `testing-readiness/README.md` and `testing_prompts/README.md`; `:9` cites `prompts/testing_prompts/README.md` and `prompt_results/testing-readiness/<test>/`. `AGENTS.md` requires a focused implementation snapshot, not a journal.

**Fix (proposed).** Replace with a short implemented-state paragraph retaining the source-verified guard facts at `:17`/`:23` (notably `engine/events.ts#scoreEventResponse` is advisory and never folded into score); remove folder paths and counts; do not edit audit folders.

## D-04 — Info — README accurate

**Evidence [source-verified].** `README.md:3-7` labels the benchmark partial and the scripted driver a regression tool; `:33` scopes "no scored archive" to the no-op run; `:48` states adapters are not integrated into N×M evaluation. **Fix:** none.

## D-05 — Critical (gate) — function-size

**Evidence [runtime-probed (reimplementation)].** `scripts/check-function-length.ts:5` `MAX_FUNCTION_LINES = 800`, empty exception maps; faithful AST scan over 618 files finds 12 violations: `applyHarvestCompletion` 1193, `machinery.ts` anonymous 1072, `activateOperationWorkOrder` 1022, `sellLivestockProduct` 950, `createAgronomySystem` 885, `advanceHerdForTick` 878, plus anonymous/factory copies and `collectLivestock` 807. `lat.md/code-quality-improvements.md:50` records splits as not applied [committed-artifact].

**Fix (proposed).** Owners of the function-size refactor should split these functions; do not raise the cap or add exceptions.

## D-06 — Critical (gate) — file-size

**Evidence [runtime-probed (reimplementation) / committed-artifact].** `scripts/file-size-baseline.json` pins e.g. `observe-views.ts: 3467`, `observe-alerts.ts: 2377`, `registry/machinery.ts: 3119`; current files are 3521, 2383 and 3164. 12 tracked source files now exceed their baselines.

**Fix (proposed).** Rebaseline deliberately after the modularization splits, or shrink the files; do not loosen the 1,500-line cap. The prior recommendation to widen `AUDIT_OUTPUT_PREFIXES` is **no longer needed** — it is already fixed.

## Blockers

`bun` unavailable → `bun run check` and CLI probes not executed; gate results are faithful reimplementations, not canonical runs. [runtime-probed]
