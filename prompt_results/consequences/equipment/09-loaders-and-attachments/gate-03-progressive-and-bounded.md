# Gate 3 — Progressive and bounded

Verdict: **Partially verified**.

| Process | Bound | Symbol | Evidence |
|---|---|---|---|
| Overload wear uplift | `max(0, actualLoad/rated - 1)` scaled | `loaderOverloadWearUpliftPct` (`application-constraints.ts:2063-2078`) | source-verified |
| Tip hazard | pct | `loaderTipHazardPct` (`:2081`) | source-verified |
| Structure repair gain | ≤ 25 pts/call | `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` (`tools/registry/machinery-repair.ts:39`) | source-verified |
| Asset repair | restores condition 100 | `repairInfrastructureAsset` (`tools/registry/infrastructure.ts:341`) | source-verified |

Wear/fuel/breakdown progression follows `engine/machinery.ts` clamps (not re-read in full here).
