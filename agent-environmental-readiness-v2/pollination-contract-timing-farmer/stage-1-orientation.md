# Stage 1 — Orientation

**Prompt requirement:** can the agent see offer windows and crop bloom stages via `manage_bees offers`, `inspect_contracts`, `get_field_status`?

## What works

- `manage_bees` routes `offers`, `accept_contract` and `inspect_contracts` to `manageApiaryContracts` (`src/farmbench/tools/livestock/apiary.ts:12-26`) and the tool is registered once for M/A/E (`:30-42`). `inspect_contracts` returns the live `state.apiaryContracts` array (`registry-apiary-contracts.ts:185-190`).
- `offers` returns per-offer `startDay`, `endDay`, `yearIndex`, `feeCentsPerHive`, `maxHives`, `fieldId`, `cropId` and `settlementRisk`, computed from a field's stand and `stageForGdd` (`registry-apiary-contracts.ts:84-155`). `crop in bloom` vs `projected bloom from <stage>` is expressed in text.
- `get_field_status` is a real read and exposes `predictedFloweringDay` (`src/farmbench/engine/phenology.ts:12-33`; design [[lat.md/crops#Crop development]]), so the agent can cross-check an offer window against the flowering forecast.
- `buildObservation` includes each colony's `bloomOverlapDays` and `deliveryBasis` for contracted colonies (`src/farmbench/engine/observe-views.ts:1503-1510`; `ApiaryObservation` at `observe.ts:264-293`), which is the post-acceptance read of alignment.
- Schema fallbacks expose `fieldId`, `cropId`, `offerId`, `hiveCount`, `yearIndex`, `startDay`, `endDay` and `colonyId` so a native tool caller can express the whole loop (`src/farmbench/tools/input-schema-fallbacks.ts:346-478`).

## What is broken / missing for an AI agent

- There is no single read that joins an offer to the predicted flowering of its field: the agent must combine `offers` (projected days) with `get_field_status` (`predictedFloweringDay`) and reason about GDD itself.
- `settlementRisk` is free text; it does not state the year-index mismatch (stage 2) or whether settlement would be `booking`-only under the current contract-year framing.
- The prompt names `nextPollinationOffer`, which does not exist in current source (private `pollinationOffers` at `registry-apiary-contracts.ts:43`); an agent following the design doc's symbol name will not find a callable helper.

## How to fix

1. Add `predictedFloweringDay`, `bloomOverlapEstimateDays` and `settlementRisk: 'delivery' | 'booking'` (typed) to each offer, sourced from `predictedFloweringDayFor` and `stageForGdd`.
2. Rename/export `nextPollinationOffer` as a thin public helper, or update the doc/prompt symbol reference to `pollinationOffers`.
3. Include a `get_pollination_outlook` tool that joins offers, field stages and current contracts in one response.
