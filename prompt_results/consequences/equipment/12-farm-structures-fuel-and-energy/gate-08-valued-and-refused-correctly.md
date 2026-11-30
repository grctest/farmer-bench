# Gate 08 — Valued and refused correctly

Structure, stored-product and energy outlets consume the same persisted
condition/spoilage truth, except diesel which carries no quality stamp.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Auction/quote tools settle from engine appraisal, never caller price | `src/farmbench/tools/registry/machinery-auction.ts#auctionSettlement`, `src/farmbench/tools/registry/quotes.ts#auctionSettlement` |
| Registration/availability predicate | Lien lock is memo-only; sale still requires release before proceeds | `src/farmbench/engine/observe-alerts.ts#SALE_REQUIRES_LIEN_RELEASE` |
| Handler | Settlement multiplies by spoilage factor / condition-derived appraisal | `src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Engine mutation | Spoiled grain downgraded at the same factor the bin reports; barn capacity loss bounds housing value | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` |
| Scheduler/Night caller | Energy settlement from metered kWh and contracted floor share | `src/farmbench/engine/diversified-enterprises.ts#energyKwhForDay`, `src/farmbench/engine/diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE` |
| Persisted state | Structure resale basis and lot grade/dock persist to sale time | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/zone-observability.ts#grade` |
| Observation/alert | Elevator rejection routes to storage management, not to a weaker outlet | `src/farmbench/engine/observe-alerts.ts#ELEVATOR_REJECTED` |
| Recovery action | Damaged output cannot regain premium value by repair-to-100 alone where spoilage persists | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` |
| Buyer/disposal gate | Digester/energy disposal nets decommission liability against proceeds | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` |
| Ledger/NAV settlement | Forced-liquidation NAV reported separately so distressed value cannot mix with holding NAV | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Diesel quality gate | MISSING — diesel lot L-001 settles quantity × price only; contaminated or wrong-grade fuel cannot be refused or discounted | MISSING |

Verdict: Partially functional
Evidence class: source-verified
