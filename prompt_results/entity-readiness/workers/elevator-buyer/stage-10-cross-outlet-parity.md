# Stage 10 — Interaction with co-op, neighbour and diseases of grading

Scope: `spot_elevator` vs `coop_contract` grade/dockage/moisture parity; neighbour/NPC grading; standing cannot bypass quality gates.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `sell_spot` (markets, `E`), `settle_elevator` (logistics, `M/A/E`), `deliver_to_coop` (community, `M/A/E`, admits `lotId`/`bushels`), `trade_with_neighbour` (community, `M/A/E`). |
| Registration / availability | `markets-tool-sell-spot.ts:78-86`, `logistics.ts:933-1496`, `community.ts:152-322,323-479`; unique registrations. |
| Handler | `deliver_to_coop` prices at `marketPrice` and calls `sellSpotLot` with no grade/shrink/dockage adjustments (`community.ts:205-226`) but splits patronage. `settle_elevator` applies full grade/dockage/shrink (`logistics.ts:1081-1295`). `sell_spot` applies grade/dockage and severe-moisture rejection (`markets-tool-sell-spot.ts:293-327`). NPC competitors advance in `competitor-arena.ts#createCompetitorSystem` and never grade lots (they are NAV/cash actors only). |
| Engine mutation | Co-op delivery mutates inventory/ledger and co-op standing (`community.ts:269-304`); neighbour sale adjusts neighbour standing (`:445-477`); elevator sale records buyer reputation (`logistics.ts:1342`). |
| Scheduler / Night caller | Night finance/market passes (`tick.ts:26-43`); NPC arena tick at `competitors`. |
| Persisted state + invariants | `state.extendedSystems.coop`, `state.extendedSystems.marketSalePaths`, `state.inventory`, `state.reputation`; invariants for coop/market paths in `invariants-extra.ts`/`invariants-advanced-systems.ts`. |
| Observation / alert | Observation `sales` slice shows `enablingTool:'sell_spot'` only (`observe-views.ts:406`); co-op status exposed by `get_coop_status`; no cross-outlet grade parity readout. |
| Ledger / NAV settlement | All outlets post through `sellSpotLot`/`postLedgerEntry`; NAV via `scoring.ts#collectRawSums` (`:447-524`). |
| Exact source symbols | `community.ts#deliver_to_coop` (155), `#trade_with_neighbour` (325); `markets.ts#sellSpotLot` (654); `market-sale-paths.ts#settledLotPriceCents` (108); `logistics.ts#settle_elevator` (936); `markets-tool-sell-spot.ts#sellSpotToolEntries` (78). |
| Evidence class | source-verified; no runtime probe. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization → `invokeTool` → outlet handler (`sell_spot` / `settle_elevator` / `deliver_to_coop` / `trade_with_neighbour`) → engine pricing reads persisted lot grade/moisture/value and buyer standing → `sellSpotLot` posts cash → Night co-op/market/finance passes → observation sales slice → `scoreFarmRun` reads cash/inventory/receivables → invariants bound standings and ledgers.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All outlets registered. |
| Reachable | Pass | No hidden prerequisite for co-op/neighbour reads; co-op delivery requires membership (`PRECONDITION_FAILED`/`join_coop`). |
| Executed | Pass | Each outlet mutates real state. |
| Effective | **Partial** | No caller-supplied premium is honoured at any outlet (`logistics.ts:1038-1041,1437-1442`; `markets.ts:697-705` cap), and grade/shrink parity holds between `sell_spot` and `settle_elevator`; but `deliver_to_coop` prices a flat `marketPrice` with no grade/dockage haircut (`community.ts:205-226`), and `settle_elevator` omits the severe-moisture rejection that `sell_spot` enforces (`EB-01`). |
| Observable + recoverable | Pass | Each outlet returns specific codes (`UNKNOWN_LOT`, `PRECONDITION_FAILED`, `BUYER_SUSPENDED`, `ELEVATOR_REJECTED`). |
| Settled + durable | Pass | Cash, co-op equity and standing persist. |
| Repeatable + economical | Pass (source) | Standing cannot bypass grade gates at the elevator outlets; co-op flat pricing is a separate documented channel. |

Stage verdict: **Partially functional** — find `EB-01` (High); co-op flat grading is noted as channel design rather than a buyer defect (`lat.md/marketing-channels.md`).
