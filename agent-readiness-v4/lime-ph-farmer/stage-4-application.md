# Stage 4 — Application

Lime must settle into soil, consume inventory, post the ledger and age staleness.

## Intended behavior

`lat.md/crops.md#Soil`, `lat.md/finance.md#Ledger` describe priced lime application.

## What works now (source-verified)

- Whole-field `order_input` + `apply_lime` still create a `lime_soil` work order settled by `applyLimeWorkOrder` (`src/farmbench/engine/crop-operations.ts:305-364`), which calls `applyLime` (`src/farmbench/engine/soil.ts:604-611`).
- **LIME-2 FIXED:** fractional zone acres accepted (`src/farmbench/engine/state/invariants.ts:946-966`).
- Zoned commitment uses `applyLimeToZones` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1116`, called from `src/farmbench/engine/crop-zone-commit.ts:447`).

## What is broken or missing now

- **LIME-3:** `variable_rate_apply` still marks lime `applied` in `lb/ac` with no inventory/ledger/pH change (`src/farmbench/tools/registry/observability-variable-rate.ts:225-228`).
- **LIME-9:** spreader omission still gets full credit (`src/farmbench/tools/registry-work-order-lime.ts:184`).
- **LIME-10:** settlement hardcodes `productId === 'lime'` (`crop-operations.ts:329`).

## Exact fixes

1. Route VRA lime through lime work orders; enforce spreader capability; store product id on the effect.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
