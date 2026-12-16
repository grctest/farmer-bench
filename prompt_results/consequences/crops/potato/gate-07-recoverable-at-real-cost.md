# Gate 7 — Recoverable at real cost (potato)

Verdict: **Pass (source-derived; not re-probed).**

- Replant: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Blight spray: public `spray_field` with label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`); reduces but does not erase pressure.
- Re-dig/sort: public harvest/storage actions; grade is capped by persisted bruise/blight.
- Re-cure / cool cellar: `store_root_crop` with `potatoCureOutcome` and `rootHoldingDays`; cannot fully undo warm/wet rot.
- Clamp protection: `protectClampLot` via `protectClampPaid` charges `PROTECT_CLAMP_COST_CENTS` once for a bounded outcome.
- Cull/feed diversion: shared disposal fallback.
- Next-season plow: mandatory paid obligation (`PLOW_OBLIGATION_HISTORY_MARKERS.potato`).

Evidence: source-verified.
