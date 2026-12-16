# Gate 7 — Recoverable at real cost (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- Re-dry/aerate: `dry_batch` rewrites moisture and restarts aging with once-only fuel/fee (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`); heat damage recovery is clamped (`clampDryBeanHeatRecovery`, `src/farmbench/engine/storage-logistics.ts`), never full.
- Recondition/regrade: public storage and sale actions; regrade follows persisted quality.
- Feed diversion: shared disposal fallback for refused lots.
- Replant: paid and only on a failed stand (`replantTriggered`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Fungicide: public `spray_field` with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`); does not erase existing pressure.

Evidence: source-verified.
