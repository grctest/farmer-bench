# Gate 7 — Recoverable at real cost (oats)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Replant: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`); the 2.5 bu/ac seed is debited again in bushels on the 32 lb/bu basis.
- Corrective spray: public with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`); does not erase accrued pressure.
- Drying/aeration: rewrites moisture and restarts aging with once-only fuel/fee (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`).
- Refused lots: shared zero-value disposal fallback; no free restoration.
- Nurse-crop termination banks only the catalog cover credit (`terminateIntercrop`, `src/farmbench/engine/intercropping.ts:427`), not a grain lot.

Evidence: source-verified.
