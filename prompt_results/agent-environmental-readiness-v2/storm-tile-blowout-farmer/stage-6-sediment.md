# Stage 6 — Sediment

Question: are erosion losses settled with real consequences?

## Design intent

`lat.md/crops.md` covers waterway sediment loss from erosion.

## What works (source-verified)

- `tile-drainage.ts#waterwaySedimentLossKgHa` (`:601-619`) and `#waterwaySedimentLossForField` (`:626-641`) quantify kg/ha from rain, slope and waterway condition; observation publishes the value.

## What is broken / missing for an AI agent

- **F-03:** the calculators are pure and no ledger/NAV path consumes them; `scoring.ts#environmentalQualityBreakdown` prices N/compaction/stone but not sediment. Sediment loss is therefore advisory only.

## How to fix

Attach a published cents/kg rate to the soil-quality NAV component or a `losses` ledger posting.
