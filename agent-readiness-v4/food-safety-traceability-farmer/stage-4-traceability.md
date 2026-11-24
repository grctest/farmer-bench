# Stage 4 — Traceability

Lot identity and lineage must be complete from field or herd to buyer.

## Intended behavior

`lat.md/compliance-trade#Food safety` describes residue test lineage and traceability as a sale gate.

## What works now (source-verified)

- **FS-2 FIXED:** `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:182-204`) now insists on a resolvable origin (`seedLotId`/`processedFromLotId`/`seedLot`/`harvestReport`/`origin`), so a bare id/productId pair is rejected. `FinishedGoodSaleBlock` returns `TRACEABILITY_INCOMPLETE` (`:206-222`) and `traceabilityLotId` emits `'UNTRACEABLE'` (`:225-226`). The v3 "foreign-matter branch is dead" finding is resolved at the contract level.

## What is broken or missing now

- Origin stamping across every collect/harvest path was not exhaustively re-probed in v4; the gate contract is source-verified, but whether every tool-created lot carries an origin is a runtime question not re-tested (explicit limit).

## Exact fixes

1. Add a seed-1 regression asserting a lot with cleared origin raises foreign-matter risk and a `TRACEABILITY_INCOMPLETE` sale block.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
