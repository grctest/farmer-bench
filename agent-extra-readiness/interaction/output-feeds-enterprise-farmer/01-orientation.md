# Stage 1 — Orientation

## Question

Before any transformation, does the agent see source lots, processed outputs and the enabling processing/enterprise tools?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects farm truth into one compact view with `opportunities`, `pendingInputs`, `workOrders` and readiness, and `lat.md/tool-domains.md#Schema fallbacks` says generated schemas cover handler argument keys such as inventory lot ids, quantity units and value-added ids. `lat.md/tool-catalog.md#Markets and logistics` and `#Crop and animal expansion` declare `sell_direct`, storage, wash/pack/grader and value-added tools. `lat.md/enterprise-economics.md#Diversified enterprises` names `apply_digestate` and `convert_field_to_energy` as exposed tools.

## What works

- The dispatcher is live and phase-gated: `invokeTool(session, 'get_observation', {})` and `invokeTool(session, 'get_inventory', {})` both returned `ok: true` on a fresh `createRun({seed:'1'})` (`--seed 1` orientation probe).
- The registry contains 410 tools; all 12 watched tools (`get_observation`, `get_inventory`, `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `process_harvest_lot`, `build_postharvest_line`, `apply_digestate`, `convert_field_to_energy`, `build_digester`, `sell_direct`, `sell_product`) are declared, in the M/A/E or `*` phase and provider-visible.
- `get_inventory` returns the four seed lots with `id/productId/quantity/unit/valueCents`, and generated schemas expose `fieldId`, `lotId`, `lineId`, `kind`, `technology`, `unit` and `quantity` with `additionalProperties: false`, so native tool callers can send real arguments.
- `get_profit_levers` is a live read-only discovery tool: the probe returned 37 levers including `build_processing_line`, `build_postharvest_line`, `convert_field_to_energy` and `build_digester`.

## What is broken or missing for an AI agent

- `buildObservation` has no inventory-lot field. Its 31 keys on seed 1 include `fields`, `herds`, `pendingInputs`, `opportunities` and `valueAdded`-independent summaries, but no lot ids, quantities or `processedFromLotId`. A probe serialization of the observation returned `processed_: false`, `milk: false` and no `valueAdded` key. The agent must call `get_inventory` separately to learn that an output exists.
- The 8-item opportunity slice is relevance-sorted: on the fresh seed-1 farm it contained poultry/crop/herd/soil/precision levers and **none** of the processing or enterprise tools, even though `opportunityAvailable('value_added_line')` is true whenever cash > 0 (`src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:317-320`). The enabling tools are discoverable only through the separate `get_profit_levers` call.
- The seed farm has no raw milk or produce lot (`L-001..L-004` are diesel, ration, bedding, parts), so the processor's input precondition is invisible until an agent creates a raw kg lot through `manage_livestock collect` — a chain the tool description states but the observation does not surface.

## Fix

1. Add an `inventory` view to `src/farmbench/engine/observe.ts#buildObservation` carrying `id`, `productId`, `quantity`, `valueCents`, `grade`, `processedFromLotId` and an explicit `zeroQuantity` flag, so source and finished lots are visible in the primary observation.
2. Raise or rotate `MAX_OBSERVED_OPPORTUNITIES` (observe.ts:45) so an available `value_added_line`/`value_added_batch`/`convert_field_to_energy` lever is not crowded out, or pin a cross-enterprise slot.
3. Keep `get_profit_levers` but advertise it in the observation when a dormant enterprise prerequisite (cash + empty field + line capital) is met.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`, `#Observation:444`, `#MAX_OBSERVED_OPPORTUNITIES:45`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16`, `#opportunityAvailable:310`, `#visibleProfitOpportunities:526`; `src/farmbench/tools/registry/observe.ts#get_inventory:333`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:251`; `--seed 1` probe fields `observationKeys`, `observationMentions`, `opportunities`, `declared`, `visibility`, `directChannels`.
