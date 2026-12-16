# Gate 7 — Recoverable at real cost (sugar_beet)

Verdict: **Pass (source-derived; not re-probed).**

- Replant: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Re-schedule defoliation / careful re-lift: public work-order actions; tare/breakage already stamped cannot be undone.
- Clamp protection: `protectClampLot` (`src/farmbench/engine/crop-quality.ts:2557`) charges `PROTECT_CLAMP_COST_CENTS` once for a bounded outcome (`protectClampPaid`, `src/farmbench/tools/registry/storage.ts`).
- Sorting/feed diversion: shared disposal fallback for refused lots.
- Next-season plow: mandatory paid obligation (`PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet`).
- Recovery never restores full value for free.

Evidence: source-verified.
