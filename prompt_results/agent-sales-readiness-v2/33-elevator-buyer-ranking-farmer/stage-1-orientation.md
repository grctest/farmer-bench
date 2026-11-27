# Stage 1 — Orientation

The agent needs each buyer's basis, freight, occupancy and net revenue before committing grain. **Partly ready:** a new read-only `get_elevator_matrix` tool exposes those fields, but `buildObservation` has no elevator buyer view and the read tool cannot be fully driven through the generated fallback schema.

## What works

- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:403-507`) returns `destinations[]` with `buyerId`, `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `queueWaitHours`, `queueIdleCostCents` and `accepted/deferred` bushels, plus the chosen buyer's `ticketLines` and `settlementCents`. It is registered through `logisticsToolEntries` (`logistics.ts:512`, `src/farmbench/tools/registry.ts:145`). [[lat.md/tool-catalog#Markets and logistics]]
- `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324`) and `get_elevator_slots` (`src/farmbench/tools/registry/foundation.ts:602-626`) expose buyer ids and arena slots.

## What is broken or missing for an AI agent

- **F-02:** `buildObservation` (`observe.ts:1179-1249`) has no elevator buyer economics slice, and no `rank_haul_destinations` opportunity with `enablingTool` exists in `visibleProfitOpportunities`.
- `get_elevator_matrix` has no entry in `TOOL_ARG_KEYS_BY_NAME` (`input-schema-fallbacks.json`); `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) lacks `bushels`, `quantityBu` and `dest`, and the handler reads only `bushels`/`quantityBu`/`lotId` (`logistics.ts:427-438`). A schema-driven agent sending `quantity` gets `VALIDATION_ERROR`.
- Arena slots shown by `get_elevator_slots` come from `state.competitors` and are not linked to the matrix in observation.

## How to fix

1. Add an `elevator` observation slice with ranked offers and same-destination arena occupancy, plus a `rank_haul_destinations` opportunity.
2. Add a `get_elevator_matrix` fallback-schema entry with `cropId`, `bushels`, `quantityBu`, `dest`, `moisturePct` and `lotId`.

## Evidence

Source-verified: `logistics.ts:403-512`; `registry.ts:145`; `observe.ts:1179-1249,1324`; `foundation.ts:602-626`; `input-schema-fallbacks.ts:346-468`. Fixed-seed probe unavailable (F-08). [[lat.md/tool-catalog#Observation and memory]]
