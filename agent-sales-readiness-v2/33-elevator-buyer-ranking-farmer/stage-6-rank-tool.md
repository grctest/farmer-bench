# Stage 6 — Rank tool

The agent expects `rankHaulDestinations` to be exposed, reachable and actually used to choose the destination. **Partly ready:** it has four live callers and a read-only tool wrapper, but an explicit `dest` silently bypasses it and two documented helpers remain dead code.

## What works

- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:178-266`) is called by `get_elevator_matrix` (`:439`), `haul_load` (`:569`), `settle_elevator` (`:863`) and `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:202`); storage overflow is a fifth caller (`src/farmbench/tools/registry/storage.ts:752`).
- `get_elevator_matrix` is registered read-only in `logisticsToolEntries` (`logistics.ts:403-512`, `src/farmbench/tools/registry.ts:145`).
- `haul_load` returns `rankedDestinations` and `rankedBuyerId` in its result data (`logistics.ts:691,707-713`).

## What is broken or missing for an AI agent

- **F-04:** an explicit `dest` uses the caller's value verbatim and skips ranking (`logistics.ts:566-580`) with no `RANKING_BYPASSED` flag. [[lat.md/tool-domains#Registry groups]]
- **F-05:** `selectElevatorBuyer` (`src/farmbench/engine/elevator.ts:551`) and `elevatorSettlementCents` (`:264-279`) appear in public barrels (`src/farmbench/public/engine.ts:476,814`, `public/engine-markets.ts:38,40`) and [[lat.md/marketing-channels#Elevator and freight]] but have no production caller. The live grade path is `gradeDiscountFromPriceCents` via `settledLotPriceCents` (`logistics.ts:1064-1097`).

## How to fix

1. Reject or flag explicit `dest` values that are not `ranked[0].buyerId` with a `RANKING_BYPASSED` result field.
2. Wire `selectElevatorBuyer` into `rankHaulDestinations` or delete it; mark `elevatorSettlementCents` as a legacy lookup in the docs. [[lat.md/marketing-channels#Elevator and freight]]

## Evidence

Source-verified: `logistics.ts:178-266,403-512,566-580,691,707-713`; `markets-tool-sell-spot.ts:202`; `storage.ts:752`; `elevator.ts:264-279,551`; `public/engine.ts:476,814`. Fixed-seed probe unavailable (F-08). [[lat.md/tool-catalog#Tool catalog]]
