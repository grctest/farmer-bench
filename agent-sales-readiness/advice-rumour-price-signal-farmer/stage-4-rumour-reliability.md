# Stage 4 — Rumour reliability

The agent reads seeded briefing rumours and expects the published reliability bands to be applied on a live path. This works mechanically: `RUMOUR_RELIABILITY` pins per-tag bands, `seededBriefingRumours` draws on the `advice` RNG stream, and `get_observation` emits one item per tag. The items are explicitly `stateChange:false`, however — they are confidence-tagged notices, not inputs to any sale — and they are attached only to the `get_observation` tool response rather than to the engine observation used elsewhere.

## What works

- `RUMOUR_RELIABILITY` publishes seven bands (`price: 0.45`, `local_yield: 0.6`, `elevator_queue: 0.7`, `contractor_availability: 0.65`, `land_equipment_sale: 0.75`, `programme_deadline: 0.5`, `weather_claim: 0.35`) at `src/farmbench/engine/info-network.ts:160-169`; `rumourReliability(tag)` looks them up and rejects unknown tags (`:171-178`). [[lat.md/information-programs#Advice and rumours]]
- `rumourItem` scales the band by the seeded draw into `confidence`, computes staleness from `observedDay - claimDay > 2`, and marks `stateChange: false` (`info-network.ts:180-227`). A unit test checks freshness, confidence ceiling and the state-change flag (`tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:365-378`).
- `seededBriefingRumours` maps `BRIEFING_RUMOUR_TAGS` to `rumourItem`, keyed by year, day and tag on the `advice` RNG stream (`info-network.ts:229-263`).
- There is a real live caller: `get_observation` imports it at `src/farmbench/tools/registry/observe.ts:14` and returns `rumours: seededBriefingRumours(seed, yearIndex, day)` in its `OK` data (`observe.ts:251-272`). `get_advice` also counts `info.rumours` in its state block (`src/farmbench/tools/registry/info-advice.ts:227-232`), and `get_info_network` reports the count (`src/farmbench/tools/registry/info-economy.ts:130-133`).

## What is broken or missing for an AI agent

- **Rumours never reach cash or a sale.** `RumourItem.stateChange` is `false` by construction (`info-network.ts:193,225`), and no sale tool reads `rumours` — `sell_spot` prices from the engine quote and settled lot value (`src/farmbench/tools/registry/markets.ts:201-210,437-473`). The lowest band (`price: 0.45`) is therefore an honest label on a signal that changes nothing.
- **Only one tool surfaces them.** `buildObservation`, `cachedObservation` and `buildBriefing` (`src/farmbench/engine/observe.ts:89-108,667,1375-1379`) do not include rumours; the engine's `Observation` type is unaware of them. The dispatcher also filters `get_observation` out of the reflection phase (`src/farmbench/runner/dispatcher.ts:486-496`), so an agent that skipped the morning call loses the briefing.
- **No claim content to trade on.** `RumourItem` carries a tag, source, confidence, two days and a freshness flag (`info-network.ts:181-194`) but no direction, magnitude or price claim. Even a willing agent cannot convert a "price rumour, 0.45 confidence" into a priced action without inventing a value.

## How to fix

1. Add a bounded `priceRumour` observation that carries a seeded directional claim and expected magnitude on the `advice` stream, with the published `confidence` and `claimDay`, so the band has an interpretable object.
2. Move rumour injection into `buildObservation` (`observe.ts:667`) so all observation consumers see the same briefing, including reflection.
3. Persist an accepted rumour (tag, confidence, claim, observed day) in the info-network state and add a sale-timing tool that records which signal informed a sale, with a fixed-seed test showing changed timing or realized price.

## Evidence

Source-verified: `info-network.ts:160-227,229-263`; `tools/registry/observe.ts:14,251-272`; `info-advice.ts:227-232`; `info-economy.ts:130-133`; `observe.ts:89-108,667,1375-1379`; `dispatcher.ts:486-496`; `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:365-378`. Runtime dispatcher probe unavailable (environment EIO), see F-13.
