# Genetics-projection farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/23-genetics-projection-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified against a stable snapshot (2026-11-27T19:56–20:05Z).
- **[RP]** runtime-probed pure functions (`/tmp/opencode/b076/probe3.ts`, Node v26 `--experimental-strip-types`), seed N/A.

Docs read: all reachable non-test `lat.md/*.md`, focused on `livestock-systems.md#Genetics and breeding` and `#Advanced reproduction`, `livestock.md#Herds`, `design-decisions.md#Evidence over claims`, `scoring.md#NAV and outcomes`, plus root `README.md`.

## Verdict table

| # | Genetics seam | Observed result | Verdict |
|---|---|---|---|
| 1 | No mutation from projection | Projection returns inflated snapshots but leaves input cohorts unchanged [RP + SV]; no tick caller [SV] | guarded |
| 2 | Curves stay separate | `survivorsAfterDays` is advisory and re-exported; `settleMortality` owns head loss [SV] | guarded |
| 3 | Timed interventions only | Real births/AI/embryo paths are Night/system driven; projection helpers are not called by them [SV] | guarded |
| 4 | Inventory truth | Head count after a tick comes from `advanceHerdForTick`/`settleMortality`, not from projections [SV] | guarded |
| 5 | Evidence class | Every claim in this folder labelled SV or RP; no inference from a helper presented as a runtime fact | guarded |

## Successful probes actually run

`projectHerdStructure({cohorts:[{0:100},{1:100},{2:100}], annualCullRate:0.9, years:3})` → 4 snapshots with heads `[[100,100,100],[217,55,10],[347,30,1],[497,17,0]]`; **input cohorts after the call remained `[100,100,100]`**. `selectMatings(...)` → one recommendation object (advisory data only). No tool/session probe was run.

## Summary

The advisory/authority split is real: projection helpers are pure or read-only and have no live tick caller; only recorded reproduction interventions and the canonical herd tick change head counts. The two findings are discoverability/documentation issues: `projectHerdStructure` has no registered tool (so the prompt's §2 "call it" step is not stageable), and the advisory mortality projection is published alongside a same-named-looking authority (`survivorsAfterDays`) with no runtime caller. Full detail in `findings-and-fixes.md`.

## Files in this folder

`no-mutation-from-projection.md`, `separate-curves.md`, `timed-interventions.md`, `inventory-truth.md`, `evidence-class.md`, `findings-and-fixes.md`.
