# Stage 3 — Trust signal

## Question

Do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a per-rumour trust value the agent can actually read and weigh?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` says `RUMOUR_RELIABILITY` and `rumourReliability` "pin rumour trust" and `rumourTruthRate` sets truth frequency. The doc comments promise the briefing item's `confidence` is the published reliability band scaled by a seeded draw ("Confidence the agent is told to place on the item", `info-network.ts:184-186`).

## What works

- The reliability table is explicit and published: `RUMOUR_RELIABILITY` (`info-network.ts:161-169`) assigns 0.45 price, 0.60 local_yield, 0.70 elevator_queue, 0.65 contractor_availability, 0.75 land_equipment_sale, 0.50 programme_deadline, 0.35 weather_claim.
- `rumourTruthRate` (`info-network.ts:143-148`) is a finite-valued clamp to [0,1]; probe: `-5 → 0`, `5 → 1`, `0.37 → 0.37`.
- The two combine into a readable per-rumour number. `rumourItem` (`info-network.ts:216-222`) computes `confidence = round(reliability(tag) * draw, 2)`, and the probe confirmed this exactly: with `seedRumour = 1`, each `confidence` equals its tag's band; with `seedRumour = 0.5`, each is about half (`price 0.45→0.23`, `local_yield 0.60→0.30`, `elevator_queue 0.70→0.35`, `land_equipment_sale 0.75→0.38`, `weather_claim 0.35→0.18`). Live seed-1 items carry values such as `price 0.38`, `local_yield 0.34` (`probe.out.json`).
- The trust value reaches the agent: `get_observation` returns the `RumourItem[]` including `confidence` and `sourceTag` (stage 1/2 probes). So a tool-calling agent can weight a low-reliability `weather_claim` (0.35 band) below `land_equipment_sale` (0.75 band).

## What is broken or missing for an AI agent

- **`RUMOUR_RELIABILITY` has no direct production consumer.** Grep finds it only inside `info-network.ts` (read by `rumourReliability`, which is read by `rumourItem`); it is not exported on a public barrel and no tool reads the table itself. The trust value is therefore reachable only through the derived `confidence` field, not through a named reliability accessor the agent can introspect. This is a discoverability/API gap rather than a broken calculation.
- **The trust signal never reaches the default prompt.** `confidence` lives in the `get_observation` tool result, but `buildObservation`/`cachedObservation` (the prompt source, `src/farmbench/providers/prompt.ts:216-233`) omit it (probe: `buildObservationHasRumours:false`). A model that does not call `get_observation` cannot weigh anything.
- **No calibration link.** `rumourTruthRate` is a clamp, not an empirical truth frequency: the helper never compares a rumour's claim to an outcome, and no consumer records whether a 0.45-confidence price rumour was actually right. The "truth rate" is the seeded draw used as a multiplier, not a measured rate, so a high-confidence rumour is not statistically more likely to be true in the simulation.
- **`RUMOUR_RELIABILITY` and `rumourReliability` are not on the public surface** (`src/farmbench/public/engine-misc.ts:86-91` re-exports `attendEvent`, `knowledgeFlagReduction`, `adjustedRiskRate`, `adviceBiasScore`, `adviceConflictDiscount`, `adviceObservation`, `adviceSource`, `rumourItem`, `rumourTruthRate`, `rumourReliability` — but not the table or `BRIEFING_RUMOUR_TAGS`). External weighting code must hard-code bands.

## Fix

1. Surface `rumours` with `confidence` in `buildObservation` (stage 1 fix 1) so the trust signal is in the default prompt.
2. Export `RUMOUR_RELIABILITY` and `BRIEFING_RUMOUR_TAGS` from `src/farmbench/public/engine-misc.ts` and regenerate `src/farmbench/api-manifest.json`.
3. Replace the pure clamp with a declared empirical truth-frequency function or record realized rumour accuracy per tag so `rumourTruthRate` matches its documented meaning; add a fixed-seed probe correlating confidence with realized claim correctness.

## Evidence citations

`src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY:161`, `#rumourTruthRate:143`, `#rumourReliability:172`, `#rumourItem:203-227`; `src/farmbench/public/engine-misc.ts:86-91`; `src/farmbench/providers/prompt.ts:216-233`; probe `evidence/probe.out.json` (`trustSignal`, `observation`); `lat.md/information-programs.md#Advice and rumours`.
