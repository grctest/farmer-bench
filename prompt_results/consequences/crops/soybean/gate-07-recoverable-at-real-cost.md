# Gate 7 — Recoverable at real cost (soybean)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Replant is paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Corrective spray is public with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`) and does not erase accrued pressure.
- Drying/aeration rewrites the lot moisture copy and restarts aging with once-only fuel/fee (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`).
- Refused lots go through the shared zero-value disposal fallback; no free full-value restoration.
- The N credit is banked once per crop-year, so a terminated failed stand cannot be re-claimed by replanting the same year (single-shot watermark).

Evidence: source-verified.
