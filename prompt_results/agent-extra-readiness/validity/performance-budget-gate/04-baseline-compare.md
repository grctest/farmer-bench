# Stage 4 — Baseline compare

Intent: `comparePerformanceProfile` compares p95 against `PERFORMANCE_BASELINE` tolerances.

## Source trace (source-verified)

- `performance.ts#PERFORMANCE_BASELINE:500-513` — 7 labels, `toleranceMultiplier: 3` (scoring_full 250 ms → 750 ms limit, phase_commit 500 → 1500, etc.).
- `performance.ts#comparePerformanceProfile:516-533` — skips labels with no expected p95 (`if (expected === undefined) continue`), computes `limit = ceil(expected * 3)`, pushes `label: p95 Xms > Yms` failures, returns `{pass, failures}`.
- `performance.ts#runPerformanceProfile:335-497` — the only producer of a `PerformanceProfile`; verifies `nightCloseSync`/`nightCloseShardedInline` parity (`:368-372`), isolates persistence samples (`:383-438`), records CPU/platform (`:486-496`).

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Comparator exists and is correct | source-verified | `comparePerformanceProfile:516-533`. |
| Comparator has no caller in `src/` or `scripts/` | source-verified | repo grep: only its definition and `tests/unit/zz-todo-v3-contracts.test.ts:279,1089` (synthetic `pass:true` + type check). |
| `runPerformanceProfile` has no caller anywhere | source-verified | repo grep: only definition at `performance.ts:335`. |
| Profile artifact is not produced by public surface | source-verified | `src/farmbench/public/*.ts` contain no `performance.ts` export. |

## Verdict
The committed baseline contract is **advisory/dead code**. `lat.md/validity.md:41` says "comparePerformanceProfile judges p95 against the committed baseline rather than one lucky sample" — true of the function, but no runtime path invokes it. The skip-unknown-label behavior (`526`) does satisfy "unlabelled cases skipped rather than invented" *if* called.

## Fix
Call both helpers from `scripts/validity-gates.ts#runSelfCheck` and `#runCollection`; attach `profile` and `profileCompare` to the emitted JSON and to a new `ValidityEvidence` gate. Delete both symbols from `scripts/unused-exports-baseline.json` once wired.
