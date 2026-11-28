# Stage 1 — Orientation

Design intent: `marketing-channels#Elevator and freight` and `tools#Observations` require moisture, dockage and defect visibility before a haul is booked.

**Status: works. (source-verified)**

`buildObservation` (`src/farmbench/engine/observe.ts`) publishes per-lot `moisturePct`, `grade`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended`, `phiViolated` and `mycotoxinRiskIndex` at `engine/observe-views.ts:651-679`, with `enablingTool:'sell_spot'` at `:680`; an elevator slice is built at `observe-views.ts`. Before booking, the read-only `get_elevator_matrix` (`tools/registry/logistics.ts:757`) reports `moisturePct`, `marketQuoteCentsPerBu`, `realizedPriceCentsPerBu`, `queueWaitHours`, `farmBookedBu`, `npcBookedBu`, `queuedBu`, `remainingCapacityBu` and a matrix `settlementCents`, and calls `buildSettlementTicket` at `:824` so the preview uses the same line-item builder.

**No finding.** The preview is correctly labelled read-only; the authoritative ticket is built at settlement (`logistics.ts:1826-1839`).

Live chain: `buildObservation` → sales slice (`observe-views.ts:619`) → `get_elevator_matrix` (`logistics.ts:757`) → `rankHaulDestinations` (`:798`) → `buildSettlementTicket` (`:824`).
