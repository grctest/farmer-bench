# Gate 7 — Recoverable at real cost (canola)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Replant: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`); the 5.5 lb/ac seed is debited again.
- Hive booking/placement: paid capacity action (`manage_bees`); cannot retroactively pollinate a closed bloom.
- Corrective spray: public with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`); reduces but does not erase pressure.
- Drying/aeration: rewrites lot moisture and restarts aging with once-only fuel/fee (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`).
- Refused lots: shared zero-value disposal fallback; no free restoration.

Evidence: source-verified.
