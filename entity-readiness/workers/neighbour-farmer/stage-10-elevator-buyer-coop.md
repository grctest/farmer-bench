# Stage 10 — Interaction with the elevator, buyer and co-op

This stage verifies that neighbour standing or NPC competition affects shared elevator access, that neighbour crops compete in the same channels, that settlement is consistent across player and NPC dealing, and that the neighbour does not bypass grade/dockage/moisture gates.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Neighbour standing/NPC competition affects elevator access | no standing predicate; NPC slots only in queue cost | n/a | `scheduleHaulBooking` checks farm bookings only | n/a | `state.scheduled` + `state.competitors.elevatorSlots` | observation `elevator.slots` | queue idle cost via `unifiedQueueIdleCostCents` | `tools/registry/logistics.ts#unifiedReceivingQueue:376`, `#scheduleHaulBooking:418` | source-verified (gap) |
| Neighbour corn/soy/wheat competes in same channels | catalog `crop_ids` stored; no production/settlement consumption | n/a | `competitorState` stores cropIds; tick ignores them | n/a | `state.competitors[].cropIds` | observation shows competitor rows | no crop sale settlement for NPC | `engine/competitor-arena.ts#competitorState:65`, `#createCompetitorSystem:140` | source-verified (gap) |
| `buildSettlementTicket` and channel prices consistent | `sell_spot` with `scheduleHaul:true`, `settle_elevator`, `deliver_to_coop` | logistics/market/community tools | ticket prices from market price + terms; co-op uses `marketPrice` | none | bookings persisted | observation `buyerTerms` | `buildSettlementTicket` + `applyReputationTermsToSettlement` | `engine/elevator.ts#buildSettlementTicket:755`, `#elevatorSettlementWithReputation:1032`, `tools/registry/community.ts#deliver_to_coop:155` | source-verified |
| Neighbour does not bypass grade/dockage/moisture gates | `trade_with_neighbour` sell uses catalog base price only | n/a | no grade/moisture/withdrawal check for raw crops | n/a | n/a | n/a | n/a | `tools/registry/community.ts#neighbourPriceCents:55`, `#neighbourSaleBlock:214` (gates only honey/processed) | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** Elevator settlement is reached through `sell_spot`/`settle_elevator` and `deliver_to_coop` (`community.ts#deliver_to_coop:155`, schema includes `lotId`, `bushels`). Neighbour trade is `trade_with_neighbour` (`product`, `quantity`).

**Registration/availability predicate.** `deliver_to_coop` is phase `M/A/E` and requires `state.extendedSystems.coop` (returns `PRECONDITION_FAILED` with `enablingTool: 'join_coop'` otherwise). Neighbour trade has no such prerequisite.

**Handler and engine mutation.** `deliver_to_coop` picks a `bu` lot, quotes `marketPrice(market, marketCrop(productId))`, calls `sellSpotLot`, splits patronage into cash and allocated equity, and adjusts co-op standing from `deliveryWindowStandingDelta`. Elevator settlement uses `buildSettlementTicket` with visible grade/moisture/drying/dockage lines and `applyReputationTermsToSettlement` for counterparty terms. By contrast, `trade_with_neighbour` sell prices a raw crop at `product.base_price.amount_cents × communityStandingMultiplier(standing)` with no grade, dockage, moisture or shrinkage check (NF-10).

**Scheduler/Night caller.** `createCompetitorSystem` refreshes slots daily but does not settle NPC grain; `applyDeliveryWindowMisses` (market-system) handles player delivery windows. No Night path settles neighbour trade.

**Persisted state and invariants.** Farm bookings in `state.scheduled`, NPC slots in `state.competitors`. `invariants-advanced-systems.ts` bounds slot bookedUnits. Standard runs lack the arena (NF-03).

**Observation/alert.** `buyerTerms` observation shows `standingBand`, `blacklisted`, `priceMultiplier`; `elevator.slots` shows capacity/booked/owner; `contractor.npcContractorCapacityPct` shows summed NPC capacity.

**Ledger/NAV settlement.** Player elevator and co-op sales post balanced ledger entries through `postLedgerEntry`. NPC NAV advances by behaviour-based bps unrelated to actual grain flow. Neighbour trade posts a balanced cash entry but bypasses the quality gate ladder.

## Stage verdict

**Partially functional.** The player's elevator/co-op settlement path is consistent and uses persisted bookings and visible tickets; queue idle cost does fold in NPC bookings. But NPC crops never compete in production/settlement, standing does not affect slot access, and neighbour sales skip the grade/dockage/moisture gates applied to the player. The co-op interaction is documented separately and works, but it is not neighbour-specific.

Gates: Exposed pass; Reachable partial (NPC absent); Executed pass (player); Effective partial (NF-05/NF-06/NF-10); Observable pass; Settled partial; Repeatability not probed.
