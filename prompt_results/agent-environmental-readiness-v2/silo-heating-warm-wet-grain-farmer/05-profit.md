# Stage 5 - Profit

Stage question: does a fixed-seed warm wet year show a real bushel loss versus an aerated counterfactual, with the event gate matching the risk predicate?

## What works

- The heating loss is a real economic loss on the lot: quantity and value fall, the grade can age, and the realized loss posts to the ledger, so it reaches cash flow and NAV (`src/farmbench/engine/market-system.ts:700-790`; `src/farmbench/engine/scoring.ts:800-810`).
- The mitigations are priced: aeration fan hours (`src/farmbench/engine/drying.ts:2199-2211`), drying fuel (`src/farmbench/engine/drying.ts#dryerBatchFuelGallons`), bin prep and structure condition multipliers on the loss.
- The warm-wet inputs are seeded and reproducible: moisture and wet hours are lot state, and the temperature is the recorded reading or a documented provisional.
- Oilseed lots do take a heavier gate when their handling class is known (`src/farmbench/engine/storage-logistics.ts:1043-1078`).

## What is broken or missing for an AI agent

- **No dedicated counterfactual lens exists.** The environmental lens set has no silo-heating or aeration comparison (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`), so the aerated-vs-unaerated profit delta cannot be evaluated from committed evidence; runtime not re-probed.
- **The "warm wet year" arm is not actually weather-driven.** Because grain temperature is a constant until the agent acts (SH-3), a warm year and a cool year differ only through moisture/precipitation and wet hours - not through bin warmth - so a paired lens would partly measure the aeration action.
- **The event gate does not exist.** The `silo_heating` event is a proposal constant only (`src/farmbench/engine/storage-logistics.ts:1123-1144`), and its proposed gate hardcodes 25 C, so "the event gate matches the risk predicate" is satisfied only by the notice path's shared boolean, not by any event roll (SH-4).
- **The reference scripted year is unprofitable** (`README.md:3`), so no profitable grain baseline is committed either.

## Verdict

The loss and mitigation economics are real and single-counted; the counterfactual is absent and partly confounded by the constant grain temperature.
