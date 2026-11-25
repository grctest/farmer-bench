# Stage 1 — Orientation

The agent needs to see remaining daily slots, queue depth, freight distance and buyer terms **before** it books a haul. **Partly ready:** market prices and graded lots are readable, and a new read-only `get_elevator_matrix` previews ranked offers and ticket lines, but the primary `buildObservation` payload still has no slot, queue, freight or delivery-miss slice and no `hauled_sale` enabling opportunity.

## What works

- `get_market_prices` (`src/farmbench/tools/registry/observe.ts:746`) and `get_inventory` (`observe.ts:342`) expose raw market state and lot grade/moisture, and `get_market_offers` (`observe.ts:1324`) exposes buyer channel ids. [[lat.md/events-markets#Markets and prices]]
- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:403-507`, `readOnly: true`) returns `destinations[]` with `buyerId`, `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `queueWaitHours`, `queueIdleCostCents`, plus `farmBookedBu`, `npcBookedBu`, `queuedBu`, `ticketLines` and `settlementCents`. It is assembled into the dispatcher through `logisticsToolEntries` (`logistics.ts:512`, `src/farmbench/tools/registry.ts:145`). [[lat.md/tool-catalog#Markets and logistics]]
- Sale-context lots are published through `SalesObservation.saleableLots` (`src/farmbench/engine/observe.ts:640-642`) and `buildObservation` (`observe.ts:1249`).

## What is broken or missing for an AI agent

- **F-02:** `buildObservation` (`observe.ts:1179-1249`) has no `elevatorSlots`, `haulQuotes`, `queuedBu` or `freight` field; the only "standing" text is an apiary-specific `buyerStanding` (`observe.ts:273,580,722,773`). An agent relying on observation cannot rank destinations or see remaining slots.
- `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has no `haul_load`/`schedule_delivery`/`settle_elevator` lever, so no enabling tool is advertised. [[lat.md/tool-catalog#Observation and memory]]
- `get_elevator_matrix` has no entry in `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.json`), and the shared `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) omits `bushels`, `quantityBu` and `dest`; an ad-hoc crop+quantity ranking request is not expressible through the generated fallback schema (a `lotId` works because the handler reads `lot.quantity`).

## How to fix

1. Add an `elevator` slice to `buildObservation` populated from `bookedDeliveryBu`, `ELEVATOR_DAILY_BU_CAP` and `rankHaulDestinations`, with remaining slots, freight and queue wait per destination.
2. Add a `hauled_sale` opportunity with `tool:'schedule_delivery'` and `enablingTool` chain so the agent discovers the booking → haul → settle sequence.
3. Register a fallback-schema entry for `get_elevator_matrix` that includes `cropId`, `bushels`, `dest`, `moisturePct` and `lotId`.

## Evidence

Source-verified: `observe.ts:342,746,1179-1249,1324`; `logistics.ts:82,178-266,403-512`; `registry.ts:145`; `input-schema-fallbacks.ts:346-468`. The fixed-seed probe was **unavailable** (injected EIO, three retries — see F-09), so no runtime observation payload was captured; no result was fabricated. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/agent-readiness#Agent readiness audits]]
