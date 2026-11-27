# Stage 1 — Orientation

The agent needs to see components, SCC tier, grade and cold-chain status before committing a milk lot. Current observation is the weakest stage for this persona: there is no dairy quality slice at all, only a binary warm-tank/cooler count buried in the herd view.

## What works

- `buildObservation` (`observe.ts:1179`) publishes general herd state and a warm-tank/cooler counter (`observe-views.ts:1428`: `(herd.tankTempC ?? 3) > 3 || cooler?.working === false ? 1 : 0`), plus saleable inventory lots with their grade and engine quote (`observe-views.ts:315-370`). [[lat.md/tool-catalog#Observation and memory]]
- `get_profit_levers` includes a dairy lever ("Feed, collect and sell milk", `profit-opportunities.ts:145-146`) gated on a dairy herd existing (`:421-422,592-593`), so the enterprise is discoverable.
- `get_herd_status` publishes care-ledger ages and neglect flags (`livestock.md:11`) and the fallback schema map includes `herd_id`/`animal_id` (`input-schema-fallbacks.json`).

## What is broken or missing for an AI agent

- No `milkObservation` slice exposes fat %, protein %, SCC (thousands/mL), the resulting `componentMultiplier`/`sccDiscount`/`netMultiplier`, the `milkGrade` label, or `tankTempC` as a number. The agent can only infer the milk check after the sale result.
- `saleableLots` prices are crop/elevator-oriented (grade discount + reputation); a `milk` inventory lot would be shown with a quote that does not include the component/SCC/local market multiplier.
- No enabling-tool hint links a warm tank to the cooling/collecting tools; the binary observation at `:1428` cannot tell the agent whether the tank is 4.5 °C (partial spoilage) or 9 °C (full dump).

## How to fix

Add a `dairyQuality` observation slice computed from `deriveMilkComponents` (`dairy-operations.ts:450`), `milkComponentPricing` (`:558`), `milkGrade` (`:305`), `tankDumpShare` (`:190`) and `milkSpoilageShare` (`:270`), with numeric `tankTempC`, SCC band and a payable per-kg preview plus enabling tools.

## Evidence

- `src/farmbench/engine/observe.ts:1179`, `observe-views.ts:1428,315-370`; `engine/profit-opportunities.ts:145-146,421-422`; `engine/dairy-operations.ts:450,558,305,190,270`.
- Probe unavailable (F-08). [[lat.md/livestock#Dairy and processing]]
