# Stage 2 — Triggering

## Intended behavior

`lat.md/nutrient-herd-detail#Body condition and hazards` states `feedHazardTrigger` flags dangerous feed and feeds the health path. `lat.md/livestock-systems#Disease and health` cites `feedHazardHealthFactor` as cutting health for contaminated ration. The design intent is that dangerous rations and stored lots fire a named trigger/notice **before or as** the hazard lands, so refusal is observable (`src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `#feedHazardLotNotice`).

## What works now

- The pure functions exist and are correct in isolation. Probe results:
  - `feedHazard('moldy grain',10)` → `{hazardous:true, risk:'high', note:'Discard if visible mold or musty smell'}`.
  - `feedHazardTrigger('moldy grain',10)` → `{triggered:true, risk:'high', message:'hazard lot moldy grain at 10 kg/head: …'}`.
  - `feedHazardHealthFactor(4,1)` → `0` (full downgrade at 4x tolerance), and returns 1 at or under tolerance (`src/farmbench/engine/livestock-health.ts:138-152`).
- The tick wiring exists structurally: it finds the active lot from `herd.feedLot?.feedLotId ?? herd.feedQuality?.sourceId`, calls `feedHazard`, multiplies `feedQuality` by `feedHazardHealthFactor`, and posts a `FEED_HAZARD_LOT` notice via `feedHazardLotNotice` when hazardous (`src/farmbench/engine/livestock-tick.ts:660-688`).

## What is broken or missing now

- **FH-2 (High): the trigger is dead for every feed the agent can actually buy or grow.** `feedHazard`'s table contains exactly four legacy strings — `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea` (`src/farmbench/engine/livestock-depth.ts:197-227`) — and any other ingredient returns `{ hazardous:false, risk:'low', note:'Unknown ingredient' }` (`:239`). The tick passes `hazardLot.productId`, a catalog SKU such as `cattle-grain`, `soy-meal`, `layer-ration`, `hay`, `silage` or `tmr-ration`. Probe:
  - `feedHazard('cattle-grain',600)` → `{hazardous:false, risk:'low', note:'Unknown ingredient'}`.
  - `feedHazardTrigger('cattle-grain',600)` → `{triggered:false, risk:'low', message:'Unknown ingredient'}`.
  - Two 365-day seasons (730 days, one with 364 moldy feeds) produced **zero** `FEED_HAZARD_LOT` notices.
- Consequently `feedHazardHealthFactor` and `feedHazardLotNotice` have **no live caller path**: both are reachable only from the branch gated on `probe.hazardous`, which is never true for a catalog feed. `feedHazardTrigger` is called only from `feedHazardLotNotice` (`src/farmbench/engine/livestock-depth.ts:86,120`).
- The only hazard signal that fires in normal play is the feed-time `assessFeedHazard` result (`src/farmbench/tools/livestock/registry-livestock.ts:372,495-521`), which is caller-declared (`moldRisk`) or species-cross-use — not a stored-lot trigger.

## Exact fixes

1. Replace the four-string table in `feedHazard` (`src/farmbench/engine/livestock-depth.ts:193-240`) with a catalog-backed lookup keyed by feed `productId`, and add a spoilage/moisture branch: a `cattle-grain`/`hay`/`silage` lot whose `storageQuality`/moisture exceeds a threshold returns the same `high`/`medium` risk classes with a SKU-specific note.
2. Pass the lot's real assay (`hazardPpb`, moisture, storage quality) into `feedHazardHealthFactor` rather than the provisional `probe.risk === 'high' ? 4 : 2` constants at `src/farmbench/engine/livestock-tick.ts:674`; this makes the downgrade graded instead of binary.
3. Keep the `FEED_HAZARD_LOT` notice idempotent (`src/farmbench/engine/livestock-depth.ts:107-130`) but route it through the observation builder so the trigger is visible the morning after it fires, not only in the raw notices array.
