# Gate 7 — Recoverable at real cost (corn_early)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Replant is paid and only allowed on a failed stand (`replantTriggered`/`replantEconomics` in `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Corrective spray is public with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`) and reduces but does not erase persisted pressure.
- Drying/aeration rewrites the lot moisture copy and restarts the aging clock with fuel/fee posted once (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`).
- Refused lots take the shared disposal fallback; no free restoration.
- Premium seed cost is charged again on replant (variety seed cost `src/farmbench/engine/varieties.ts:50`).

Evidence: source-verified.
