# Stage 5 — Harvest and postharvest — greenhouse farmer

**Verdict: Partially functional. Evidence: source-verified.**

`harvest_field`, `build_postharvest_line`, `process_harvest_lot` and `get_postharvest_status` must enforce daily capacity, labor/energy, trim loss, positive `*-GRADED` lots, grade-table pricing and caller-price rejection.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status` | `tools/registry/crop-animal-expansion.ts:129`, `registry-work-order-harvest.ts` | source-verified |
| Engine | `engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot` | line capital, per-day capacity, source-lot consumption (`:397`), graded lot mint | source-verified |
| Pricing | `engine/market-sale-paths.ts#settledLotPriceCents` | grade-table price, caller price ignored | source-verified |
| Capacity projection | `get_postharvest_status` | no `pendingRawLb`/`capacityLbPerDay`/`projectedProcessingDays`; no `confirmLotId` guard (GRH-04) | source-verified |
| Ledger | labor/energy postings | once per processing day | source-verified |

## Trace

- **Exposed / reachable:** all tools registered; line must exist and have daily capacity.
- **Executed / effective:** source lots consumed and positive `*-GRADED` lots minted; trim loss and grade pricing engine-owned.
- **Observable / recoverable:** status exists but under-projects pending pounds against capacity and lacks an ambiguity guard (GRH-04).
- **Settled / durable:** unique lot ids; NAV includes graded inventory after Night.
- **Repeatable:** second processing cycle works; consumed-lot reprocess fails safely.

## What works
Source-lot consumption, positive graded lots, grade-table pricing and caller-price rejection are live.

## What is broken or missing
GRH-04 (Medium) — capacity/provenance under-observed; ambiguous lot match has no `confirmLotId` guard.

## How to fix
Add `pendingRawLb`, `capacityLbPerDay`, `projectedProcessingDays` to `get_postharvest_status` and require `confirmLotId` when several raw lots match in `engine/postharvest.ts#processHarvestLot`.
