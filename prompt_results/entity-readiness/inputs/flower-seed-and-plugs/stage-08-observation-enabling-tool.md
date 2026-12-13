# Stage 8 - Observation and the enabling tool

Observation and availability must disclose on-order and in-inventory seed, lead time, crop identity and the next enabling tool, and the seed lot must gate the plant order.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Pending orders are disclosed | Pass | source-verified | `pendingInputs` in `src/farmbench/engine/observe.ts#buildObservation` (documented in `lat.md/tools.md`); `src/farmbench/engine/observe.ts:295` includes `fuel_delivery`/`input_order` |
| In-transit cash is disclosed | Pass | source-verified | `inputMarketObservation.inputOrdersInTransitCents` (`src/farmbench/engine/input-market.ts:1570-1600`) |
| Seed shortage names the enabling tool | Pass | source-verified | `SEED_INVENTORY_SHORTAGE` with `enablingTool: order_input` (`input-market.ts:1547-1600`) |
| The plant order is gated on the seed lot | Pass | source-verified | `requireSeedInventoryForPlantOrder` at `src/farmbench/tools/registry-work-order-planting.ts:1552-1555` |
| Crop identity is disclosed before planting | Pass | source-verified | `productId` in the gate result and the `seed lot is not <product> seed` error (`:1137-1150`) |
| Tool availability reflects the prerequisite | Pass | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState`; `plant_field` stays available and the gate reports the shortage |
| Plug purchase is disclosed as unusable | **No** | source-verified | Nothing in the observation or order result says a `plug-*` lot cannot satisfy `seed-<cropId>`; the plug result looks like any seed order |

## Full trace

- **Public tool:** `get_observation`, `order_input`, `plant_field`.
- **Handler:** `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `inputMarketObservation`.
- **Mutation:** none (observation).
- **Night caller:** observation is rebuilt each round.
- **Observation:** `inputMarket` slice, `pendingInputs`, shortage alerts.
- **Ledger effect:** none.
- **Source symbols:** `buildObservation`, `inputMarketObservation`, `availableToolsForState`.
- **Evidence class:** source-verified.

## Analysis

For seed SKUs the loop is legible: an active plant order short of seed produces an alert that names `order_input`, and the gate names the exact product id expected. For plugs the loop is misleading: the agent can buy the plug, see the order and the lot, and still be short of `seed-cut_flowers` with no warning that the plug is the wrong input kind.

## Stage findings

- **FLW-01 (High):** plug purchases are not disclosed as unusable for planting.
