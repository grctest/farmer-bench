# Stage 5 — Traceability

Check: Check `traceabilityComplete`; does an incomplete chain change acceptance, or only emit a notice?

## What works

`traceabilityComplete` (`src/farmbench/engine/food-safety.ts:310-333`) is a real gate: `lotConsumptionBlock` refuses untraceable lots with `TRACEABILITY_INCOMPLETE` and enabling tool `record_chain_audit` (`:461-467`); `sellLivestockProduct` filters untraceable lots (`registry-livestock-sales.ts:598-600`); `value-added-processing.ts:426` refuses processing without a traceable source. Grain observation surfaces `traceable` and `provenanceLotId` (`observe-views.ts:677-678`).

## What is broken or missing for an AI agent

For grain spot sales the field is only reported; `sell_spot` does not call `lotConsumptionBlock`. [[lat.md/compliance-trade#Food safety]] describes a shared gate, but the crop-sale path does not use it, so an untraceable grain lot can still settle cash.

## How to fix

Wire `lotConsumptionBlock` (or a traceability-only variant) into `sell_spot` before `sellSpotLot`, with the same enabling tool.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
