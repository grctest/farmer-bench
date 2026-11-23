# Stage 1 — Orientation

Before selling, the agent needs to see whether the run requires delivery, which buyer requires it, and which lot is deliverable. The read surface is partly healthy — lots, market quotes and generic opportunities are published — but the enforcement setting itself is invisible: it is computed on the fly by a pure function, never stored in state, so `get_observation` has nothing to show, and the provider prompt never mentions the one argument that turns enforcement on.

## What works

- `sell_spot` reads an engine quote, `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts#counterpartySalePriceCents:819-833`), derived from state market prices (`:824`) times `reputationPriceMultiplier` (`:828-832`). Probe with `market.corn=500`: `effectivePriceCentsPerUnit=500`, `revenue=5000`. No caller mark enters this quote.
- Observation publishes opportunities with an `enablingTool` field (`src/farmbench/engine/observe.ts#buildObservation:1215-1222`, type at `:307-320`) and notice/deadline read hints (`enablingTool` at `:319`, `:344`), so the general discovery pattern exists. [[lat.md/tool-catalog#Observation and memory]]
- The public schema exposes the needed arguments: `input-schema-fallbacks.json` entry `tools.sell_spot` includes `lotId`, `enforceDelivery`, `scheduleHaul`, `destination`, `deliveryDay`; `haul_load` includes `lotId`, `bushels`, `dest`, `fieldId`. [[lat.md/tool-domains#Schema fallbacks]]
- Grade and moisture are observable on the lot before the sale: `sell_spot` reads `lot.grade`, `lot.moisturePct`, `effectiveGrade` and `mycotoxinRisk` (`registry/markets.ts:428-436,654-669`) and returns them in result data.

## What is broken or missing for an AI agent

- **No enforcement/buyer-delivery view.** `deliveryEnforcementEnabled` (`market-system.ts:54-81`) is a pure state read with no backing field; `buildObservation` (`observe.ts:1208-1222`) publishes `opportunities`, `domains`, `capacity`, `notices` but nothing about delivery enforcement or per-buyer delivery requirements. Probe shows `elevator=undefined` and `enforceDefault=false` with no observation surfacing them.
- **No sale/delivery opportunity.** `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-70`) has `direct_sale` (`:36-40`) and `specialty_sale` (`:41-46`) but no `sell_spot`, `schedule_delivery`, `haul_load` or `settle_elevator` entry; the canonical spot-sale route is undiscoverable through `get_profit_levers`/`get_observation`. [[lat.md/agent-readiness]]
- **Provider hint hides the enabling argument.** `src/farmbench/providers/prompt.ts:98,123` advertises `sell_spot: ['crop','lotId','qty','scheduleHaul']` and says nothing about `enforceDelivery`; `haul_load`/`schedule_delivery` hints (`:126-127`) omit `dest`, `fieldId`, `deliveryDay`. An agent following the hint will never enable or satisfy the gate.

## How to fix

- Store the run-level setting in state (e.g. `runRules.deliveryEnforcement`) so `buildObservation` can publish it as `deliveryEnforcementEnabled` with the active buyer list; populate from run config rather than a pure predicate.
- Add `PROFIT_OPPORTUNITIES` entries: spot sale (`tool: 'sell_spot'`, `requires: 'a graded grain lot'`), plus delivery prerequisites (`schedule_delivery`, `haul_load`, `settle_elevator`) with `enablingTool` chains, so the four-call sequence is discoverable. [[lat.md/tool-catalog#Markets and logistics]]
- Extend `CORE_TOOL_ARGUMENTS.sell_spot` in `providers/prompt.ts:123` with `enforceDelivery`, `destination`, `deliveryDay`, and the haul/delivery hints with `dest`, `fieldId`, `bushels`.

## Evidence

Source-verified: `market-system.ts:54-81,819-833`; `observe.ts:307-320,1208-1222`; `profit-opportunities.ts:16-70`; `input-schema-fallbacks.json` (`tools.sell_spot`); `providers/prompt.ts:92,98,123,126-127`. Seed-1 dispatcher probe: `configId=standard enforceDefault=false elevator=undefined`, `sell_spot` quote `eff=500`, `revenue=5000`. Runtime caveat: the shared 9p mount is intermittently EIO (Info F-07); probe executed successfully here.
