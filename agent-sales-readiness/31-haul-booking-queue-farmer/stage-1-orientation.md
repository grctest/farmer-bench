# Stage 1 — Orientation

Before booking, the agent needs to see remaining daily slots, queue depth and freight per destination, and the sale/grade opportunity with an enabling tool. The public read surface is healthy for general state, but there is **no pre-booking view of elevator slots, queue depth, freight or buyer terms** anywhere in the observation, and no haul/sale enabling opportunity. The agent must guess destination ids and discover the cap by trial rejection. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tool-domains#Schema fallbacks]]

## What works

- `get_observation` is live: `buildObservation` (`src/farmbench/engine/observe.ts:667`) publishes `opportunities`, `capacity`, `notices`, `workOrders`, `deadlines`, `finance.navCents` and `reputation` (`:435-440,444-612,1114-1120,1215-1216`); it is registered at `src/farmbench/tools/registry/observe.ts:260` and wired into dispatcher sessions (`src/farmbench/runner/dispatcher.ts:1308-1318`). [[lat.md/tools#Observations]]
- `get_market_standing` is a `phase:'*'` read-only tool that returns `counterpartyStanding`, `blacklistedBuyers` and `directSales` (`src/farmbench/tools/registry/market-channels.ts:184-203`), so the agent can read a buyer's standing before deciding where to haul.
- `get_field_status` / field observations expose inventory lots, moisture and grade inputs the haul tools consume (`observe.ts:505`; `src/farmbench/engine/observe.ts:749-763` for the analogous apiary standing view). Fallback schemas expose the real handler argument keys: `bushels`, `dest`, `deliveryDay`, `lotId`, `inspect`, `quantityBu`, `priceCentsPerBu` (`src/farmbench/tools/input-schema-fallbacks.json`, `input-schema-fallbacks.ts:231-233,372-380`). [[lat.md/tool-domains#Schema fallbacks]]
- `rankHaulDestinations` itself is a callable engine helper (`logistics.ts:92`) and is reachable indirectly through `sell_spot`/`settle_elevator` result data; a fixed-seed direct call returned two comparable offers (see Evidence).

## What is broken or missing for an AI agent

- **No slot/queue/freight observation.** Nothing in `Observation` (`observe.ts:444-612`) carries booked bushels per destination, remaining `ELEVATOR_DAILY_BU_CAP`, `queueWaitHours` or freight cents. `capacity` (`:455-462,1114-1118`) is scheduler machine/crew slots, not elevator receiving capacity. The agent cannot rank destinations through a read tool before booking.
- **No enabling opportunity for the haul path.** `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:16-160`) lists 20+ levers (direct_sale, specialty_sale, contract_sale, storage, …) but none for `schedule_delivery`, `haul_load` or `settle_elevator`, so `buildObservation.opportunities` never teaches the tool chain. [[lat.md/tools#Observations]]
- **Buyer id discovery is implicit.** `rankHaulDestinations` uses catalog channel ids such as `spot_elevator`/`coop_contract`, while `schedule_delivery` defaults to `'elevator'` (`logistics.ts:487`). Without a pre-booking ranking read the agent cannot learn which id to book (see F-02).
- `schedule_haul_booking` has a stale fallback-schema entry (`['action','lotId','pickupDay','transport','transportCondition','weightKg']` in `input-schema-fallbacks.json`) that does not match the real handler args (`deliveryDay`, `bushels`, `dest`) and is not a registered tool — it is only an internal helper of `sell_spot` (`markets.ts:289`). Merged COMMON keys rescue the real args, but the entry is misleading schema drift (F-12).

## How to fix

- Add an `elevatorSlots` / `haulQuotes` slice to `Observation` (`observe.ts:444-612`) built from `bookedDeliveryBu` and `rankHaulDestinations`, exposing per-destination `remainingBu`, `freightCents`, `queueWaitHours` and `netRevenueCents`, populated in `buildObservation` (`:667`).
- Add a `hauled_sale` opportunity to `visibleProfitOpportunities` (`profit-opportunities.ts:16-160`) with `tool:'schedule_delivery'` and `requires:'a bu lot and an open delivery day'`, so the four-step chain is surfaced with an enabling tool.
- Remove or correct the `schedule_haul_booking` fallback entry (`input-schema-fallbacks.json`) to the handler's real key set, or register the helper as a documented read tool.

## Evidence

- Source: `observe.ts:435-440,444-612,667,749-763,1114-1120,1215-1216`; `tools/registry/observe.ts:260`; `profit-opportunities.ts:16-160`; `input-schema-fallbacks.json` (`schedule_haul_booking`, `haul_load`, `schedule_delivery`, `settle_elevator` keys); `input-schema-fallbacks.ts:231-233,372-380`; `market-channels.ts:184-203`.
- Fixed-seed probe (`--seed 1`, `createRun → createSession → invokeTool`, this run): direct `rankHaulDestinations(state, {catalog:run.catalog,seed:'1'}, 'corn', 5000)` returned `spot_elevator` net 2,280,020¢ and `coop_contract` net 2,268,920¢, both `queueWaitHours:0`, `acceptedTodayBu:5000`, `deferredBu:0`. The probe ran successfully; the brief's documented EIO flakiness is recorded as a caveat in F-12.
