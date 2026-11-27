# Stage 1 — Orientation

Check: Does `buildObservation` surface moisture, shrink and drying terms before the agent markets a lot?

## What works

The grain sale slice of `buildObservation` (`src/farmbench/engine/observe.ts:2280-2287`, `:3093`; `src/farmbench/engine/observe-views.ts:601`) publishes `moisturePct`, `moistureDiscountCents`, `projectedMoisturePct`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended`, the grade-adjusted `netQuoteCentsPerUnit` and `enablingTool: 'sell_spot'` (`observe-views.ts:620-680`). `moistureSettlementPreview` (`harvest.ts:692-709`) supplies the two moisture fields (`:641-647`, `:669-670`). [[lat.md/marketing-channels#Elevator and freight]] describes the buyer-term surface.

## What is broken or missing for an AI agent

`get_market_offers` (`src/farmbench/tools/registry/observe.ts:1550-1581`) shows only a raw `marketPrice` quote: no per-point shrink rate, drying gate or fee. `input-schema-fallbacks.json` lists a `priceCents` key for `sell_spot` that the tool rejects later (`markets-tool-sell-spot.ts:187-199`), which can mislead a schema-driven agent.

## How to fix

Publish the elevator handling profile fields actually used at sale (`elevator_drying_gate_pct`, drying fee rate, shrink rate) in the saleable-lot row, and remove `priceCents` from the `sell_spot` fallback keys.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
