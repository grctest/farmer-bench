# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree with fixed-seed dispatcher probes.

## Cited anchors (resolved)

| Anchor | File present | Symbol present | Live caller (src, excluding public barrels/tests) |
|---|---|---|---|
| `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` | yes | yes | `src/farmbench/tools/registry/logistics.ts:570` (`rankHaulDestinations`) |
| `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` | yes | yes | `elevatorQueueCost` (`elevator.ts:129`) → `elevatorBuyerAlternatives` (`elevator.ts:613`) |
| `src/farmbench/engine/elevator.ts#selectElevatorBuyer` | yes | yes | **none** (tests + public barrel only) |
| `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents` | yes | yes | `logistics.ts#settle_elevator` / `get_elevator_matrix` |
| `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` | yes | yes | `get_elevator_matrix`, `haul_load`, `sell_spot`, `settle_elevator`, `storage.ts:2163` |
| `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` | yes | yes | `src/farmbench/runner/dispatcher.ts:466`, `src/farmbench/engine/facade.ts:317` |
| `src/farmbench/engine/competitor-arena.ts#competitorQueueBuForAbsoluteDay` | yes | yes | `logistics.ts#competitorQueueBuForDay` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation tool |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | `observe-views.ts:7969` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | `settle_elevator`, `sell_spot` |
| `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` | yes | yes | registry schema generation |

## lat.md references resolved

- `lat.md/events-markets.md` (buyer bids/basis, supply shocks, competitors)
- `lat.md/community-welfare.md` (counterparty reputation, buyer standing)
- `lat.md/marketing-channels.md` (elevator/freight, ranking, settlement tickets)

## Evidence classes by document

| Document | Evidence class |
|---|---|
| `01-orientation.md` | `runtime-probed` (observation keys) + `source-verified` |
| `02-alternatives.md` | `runtime-probed` (ordering) + `source-verified` (caller chain) |
| `03-basis-rejection.md` | `runtime-probed` (all four rejection cases) |
| `04-competitor-occupancy.md` | `runtime-probed` (scenario matrix) + `source-verified` |
| `05-queue-interaction.md` | `runtime-probed` (rank vs haul queue) + `source-verified` |
| `06-rank-tool.md` | `runtime-probed` (matrix reachability) + `source-verified` |
| `07-realized-buyer.md` | `runtime-probed` (full loop, book cap) |
| `08-settlement-and-evidence.md` | `runtime-probed` (cash, NAV, reputation) + `source-verified` (replay) |
| `findings-and-fixes.md` | mixed, each finding cites a probe or symbol |

## Anchors checked

- Missing anchors: 0
- Named symbols with zero live callers: 1 (`selectElevatorBuyer`) — recorded as F6
- lat.md references unresolved: 0

## Limits

- A full 1,460-tick season was not ticked; see `probe-evidence.md` for the exact probe setup.
- Probes inject harvested corn lots rather than growing a crop, because a live harvest spans most of a season.
