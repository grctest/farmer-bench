# Stage 6 — Quality aging

Stored-grade aging of grades must affect settled sale value.

## Intended behavior

`lat.md/marketing-channels#Elevator moisture disposition` describes grade aging and moisture disposition at sale.

## What works now (source-verified)

- **F-05 FIXED:** mycotoxin/grade/mixing dockage and moisture rejection settle to cash (`src/farmbench/tools/registry/logistics.ts`, `markets.ts`); v3 probe-confirmed.

## What is broken or missing now

- **BS-05:** `src/farmbench/engine/crop-quality.ts:409-452` still regrades only root-weight lots; grain stored-grade never ages in storage. `binGradeAfterMixing` remains dead (BS-04).

## Exact fixes

1. Add a grain grade-aging ladder, wire `binGradeAfterMixing`, and reconcile the settlement ticket discount with cash.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
