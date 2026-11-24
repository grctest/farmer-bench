# Stage 5 — Alternatives

Beneficial releases and mechanical weed control must be real non-chemical options with real costs.

## Intended behavior

`lat.md/precision-agronomy#Beneficial insects`, `lat.md/compliance-trade#Application label checks` describe beneficial suppression and weed-tool economics.

## What works now (source-verified)

- `release_beneficials` posts real cash and a field record; **IPM-12 FIXED:** `fieldPestSuppression` (`src/farmbench/engine/agronomy.ts:244-256`) now applies pest-specific `beneficialSuppression` in settlement (`:874`).
- Mechanical weeding orders are reachable and gated (`WEED_TOO_LARGE_FOR_MECHANICAL`, `HOE_NON_ROW_CROP`).

## What is broken or missing now

- **IPM-8:** `WEED_TOOL_ECONOMICS`/`weedToolEconomics` (`src/farmbench/engine/application-constraints.ts:1216-1238`) still have no settlement caller, so steel costs are not charged.
- **IPM-15:** seedbank growth saturates in days, making the weeder effectively unusable on seed 1.

## Exact fixes

1. Charge `weedToolEconomics(tool)` at completion; slow seedbank escape or widen the controllable band.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
