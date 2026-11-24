# Stage 1 — Orientation

The agent must see treatment records, withdrawal clocks and lineage gaps before a sale is attempted.

## Intended behavior

`lat.md/compliance-trade#Food safety` and `lat.md/livestock-systems#Disease and health` describe visible withdrawal clocks, test outcomes and lineage gaps with enabling tools.

## What works now (source-verified)

- `herdWithdrawalActive` uses treatment start plus withdrawal ticks (`src/farmbench/engine/food-safety.ts:60`); `withdrawalTicksRemaining` (`src/farmbench/engine/livestock-health.ts:63`) is surfaced in `observation.readiness.herdCare` (`src/farmbench/engine/observe-views.ts:1588-1591`).
- `FinishedGoodSaleBlock` (`food-safety.ts:206-222`) now names `WITHDRAWAL_ACTIVE` and `TRACEABILITY_INCOMPLETE` blocks — a real observable sale-gate contract (post-v3 fix).

## What is broken or missing now

- **FS-5:** `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:87`) still omits treatments/withdrawal; there is no residue/lineage read tool. The alert carries no numeric countdown.

## Exact fixes

1. Add withdrawal/treatment fields to `get_herd_status` and a `get_food_safety_status` read tool exposing lineage and residue state.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
