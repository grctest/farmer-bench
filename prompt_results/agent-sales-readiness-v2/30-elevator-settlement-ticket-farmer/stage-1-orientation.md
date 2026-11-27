# Stage 1 — Orientation

**Status: works.**

`buildObservation` (`src/farmbench/engine/observe.ts:2280`) publishes per-lot `moisturePct`, `grade`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended`, `phiViolated` and `mycotoxinRiskIndex` at `engine/observe-views.ts:651-677`; the enabling tool `sell_spot` is attached at `:679`. `buildObservation` also publishes an elevator slice at `observe-views.ts:1207`.

Before a truck is booked, the read-only tool `get_elevator_matrix` (`tools/registry/logistics.ts:754-888`) reports `moisturePct`, `dest`, `marketQuoteCentsPerBu`, `realizedPriceCentsPerBu`, `queueWaitHours`, `queueIdleCostCents`, `farmBookedBu`, `npcBookedBu`, `queuedBu`, `remainingCapacityBu`, `receivingDestinations`, `ticketLines` and `settlementCents` (`:833-884`). It calls `buildSettlementTicket` at `:824-832`, so the preview uses the same line-item builder as settlement.

**No finding.** The agent can see the lot's physical flags and a pre-haul ticket preview. Note that the preview's `settlementCents` is an estimate from the matrix's simplified inputs, not the authoritative receipt (the authoritative ticket is built at settlement in `logistics.ts:1826-1839`); the field is appropriately labelled as a read-only matrix preview (`logistics.ts:763-764`).

Live-caller chain: `buildObservation` (`observe.ts:2280`) → sales slice (`observe-views.ts:619`) and elevator slice (`:1207`); `get_elevator_matrix` (`logistics.ts:754`) → `rankHaulDestinations` (`:798`) → `buildSettlementTicket` (`:824`). Source-verified, not runtime-probed.
