# Gate 7 — Recoverable at real cost (winter_wheat)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Replant: paid, only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`). Replanting after winterkill costs seed and field work again.
- Feekes-timed spray: public `spray_field` with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`); reduces but does not erase `blightPressure`/DON risk.
- Drying/aeration: rewrites lot moisture and restarts aging with once-only fuel/fee (`dryGrainLot`, `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`).
- Straw is only recovered at harvest (`crop-completion-harvest.ts:574-585`); a failed stand mints no straw lot.
- Refused grain takes the shared disposal fallback; no free restoration.

Evidence: source-verified.
