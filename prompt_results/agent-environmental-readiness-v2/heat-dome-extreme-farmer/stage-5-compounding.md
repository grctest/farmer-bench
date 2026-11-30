# Stage 5 — Compounding

## What the agent needs

The dome must interact with other events through a compound factor rather than being ignored.

## What works

- `compoundEventFactor(activeCount)` (`events.ts:1032`) is stamped onto triggered events (`events.ts:606-615`) and now published by `get_disaster_campaign` (`tools/registry/events.ts:195`). [source-verified]
- `compoundFactor` feeds `eventLossCents` for fire repairs (`events.ts:621-641`) and appears in notices/observation (`events.ts:729-737`, `observe-views.ts:1112-1120`). [source-verified]
- Docs: `lat.md/events-markets.md#Markets and risks#Event magnitude and breadth`. [source-verified]

## What is broken or missing

- **D-04 (High):** compounding is not causal for crops — agronomy does not read `compoundFactor`; overlapping hazards do not compound crop stress. [source-verified]

## How to fix

Pass `compoundFactor` into the crop stress path and align `EVENT_MAGNITUDE_CEILING = 1.5` with the compound cap 2.

## Renewal (current source)

Stage is fully functional: `agronomy.ts:1171` reads `compoundLossFactor(state)` and folds it into the crop-stress path, and `get_disaster_campaign` publishes the compound factor. D-04 is resolved; the former crop-causality gap is closed.
