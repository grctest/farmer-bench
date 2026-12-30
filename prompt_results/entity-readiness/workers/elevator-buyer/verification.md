# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree for the elevator-buyer audit. No runtime probe, no `bun test`, no model provider run. Evidence class: `source-verified`; `committed-artifact` where a checked-in test is cited.

## Fixed seed / ruleset / scenario / horizon

Not executed. Recorded for a future probe: seed `workers-elevator-buyer`, default catalog bundle, `buildStartingState` opening scenario, 365-day crop year with the competitor arena attached by `createCompetitorSystem` (`runner/dispatcher.ts`).

## Primary source anchors

| Anchor | File | Symbol | Live caller | Evidence class |
|---|---|---|---|---|
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | `logistics.ts` (settle_elevator, get_elevator_matrix), `community.ts` | source-verified |
| `src/farmbench/engine/elevator.ts#buyerDispositionForMoisture` | yes | yes (alias) | none internal (alias of `elevatorMoistureDisposition`) | source-verified |
| `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU` | yes | yes | `crop-haul.ts#haulHandlingFeeCents` (haul completion), observe-views, logistics export | source-verified |
| `src/farmbench/engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY` | yes | yes | `work-order-planning.ts`, `observe-views.ts`, `logistics.ts` | source-verified |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | `scenario.ts` seeding, `buyer-standing.ts`, `negotiation.ts` | source-verified |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | `community.ts` (coop), classification helper | source-verified |
| `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries` | yes | yes | exported projection only (no registry consumer) | source-verified |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | `TOOL_REGISTRY` assembly | source-verified |
| `src/farmbench/catalog/community.ts#loadCommunityCatalog` | yes | yes | catalog loader | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation path | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | dispatcher tick | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | settlement, haul completion | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV/score | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | tick/phase boundary | source-verified |

## Additional anchors traced in this pass

| Anchor | Live consumer |
|---|---|
| `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingKey`, `#buyerStandingBlock`, `#recordBuyerSale` | settle_elevator, sell_spot, settle_negotiated_sale, get_reputation, buyerStaffView |
| `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#settlementCashReconciliation`, `#assertLotSaleable`, `#elevatorMoistureDisposition`, `#elevatorQueueCost` | settle_elevator |
| `src/farmbench/engine/crop-haul.ts#haulHandlingFeeCents`, `#applyHaulWorkOrder` | haul completion |
| `src/farmbench/tools/registry/logistics.ts#schedule_delivery`, `#haul_load`, `#settle_elevator`, `#get_elevator_matrix`, `#receivingCapacityBu`, `#competitorQueueBuForDay` | TOOL_REGISTRY (via logisticsToolEntries) |
| `src/farmbench/engine/competitor-arena.ts#competitorElevatorQueueUnits`, `#competitorQueueBuForAbsoluteDay`, `#elevatorSlots` | competitor system (dispatcher), slot report, booking gate |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | observation (elevator slice + slots) |
| `src/farmbench/tools/registry/community.ts#buyerStaffView`, `#communityElevatorSlotEntry` | get_reputation/get_community, navigation alias |
| `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool`, `#openNegotiationTool`, `#makeNegotiationOfferTool` | TOOL_REGISTRY (advancedSystemsToolEntries) |
| `src/farmbench/catalog/data/negotiation/profiles.json#neg-buyer-standard` | negotiation profile selection |
| `src/farmbench/catalog/data/grain-handling/receiving.json` | slot capacity per receiver |

## lat.md references checked

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Committed artifacts referenced (not re-run)

- `tests/unit/entity-readiness/workers-elevator-buyer.test.ts` — EB-01..EB-12: 24 % severe-moisture rejection, single cash posting, ticket id persistence, fabricated id, named-contact id, buyer profile identity normalization, evening booking rejection, `enforceDelivery:false` cannot bypass hours, hours/slots observation, farm reservation mirror across refresh, blended standing + dockage visibility, unhauled lot enabling tools, haul alert, reservation-price weight, tool constant parity, alias schema parity, community alias identity, year-boundary slot wrap.

## Commands deliberately not run

- `bun test` and the full check chain (per prompt: do not run).
- Any live model provider.
- Any fixed-seed dispatcher probe (requires explicit operator authorization; none granted).

## Summary

- Primary anchors checked: 14 (0 missing).
- Additional anchors traced: 21.
- Committed-artifact tests referenced: 1 file (not executed).
- Runtime-probed claims: 0.
- Findings: 1 High, 3 Medium, 5 Low.
