# Stage 5 — Hazard interplay: feed hazards and health-factor cuts

## Intended behavior (from lat.md)

"feedHazardHealthFactor cuts health for contaminated ration"; `feedHazardTrigger` flags dangerous feed and feeds the disease/health system (`lat.md/nutrient-herd-detail.md#Body condition and hazards`, `lat.md/livestock-systems.md#Disease and health`). Two distinct paths exist: (a) the **feed tool** path via `assessFeedHazard` (`lat.md/tool-plumbing.md#Livestock tools`), and (b) the **Night tick** hazard-lot downgrade via `feedHazard` → `feedHazardHealthFactor` (`src/farmbench/engine/livestock-tick.ts:674`).

## What works now (seed-1 probe)

- Feed-path hazards mutate state. `manage_livestock` `feed` with `moldRisk:'moldy'` cut sheep health 82 → 74.5 (~8 points) and applied a 0.4 value factor; feeding cattle `mineral-mix` to sheep via `feed` cut health 74.5 → 63 (~12 points, `COPPER_TOXICITY`). Implemented in `assessFeedHazard` (`src/farmbench/engine/livestock-ration.ts:257-300`, copper branch at 281-288) and applied at `src/farmbench/tools/livestock/registry-livestock.ts:372-382,420-445`.
- `feedHazardHealthFactor` is a real, bounded multiplier (`src/farmbench/engine/livestock-health.ts:138-152`), and `feedHazardTrigger` / `feedHazardLotNotice` produce a named `FEED_HAZARD_LOT` notice when a hazardous lot is active at Night (`src/farmbench/engine/livestock-depth.ts:82-133`).

## What is broken or missing now

- **The Night hazard-lot downgrade is unreachable through public tools.** `feedHazard` recognizes only four ingredient strings — `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea` (`src/farmbench/engine/livestock-depth.ts:193-240`) — and none is a catalog product id. The catalog feed products are `layer-ration, cattle-grain, fodder-roots, soy-meal, mineral-mix, sheep-mineral, tmr-ration, broiler-starter, broiler-grower, broiler-finisher, hay, silage` (`src/farmbench/catalog/data/products/feed.json`). The tick's `hazardLot` lookup uses `herd.feedLot.feedLotId ?? herd.feedQuality.sourceId` and matches `lot.productId` against those strings, so `probe.hazardous` can never be true; the multiplier and `FEED_HAZARD_LOT` notice at `src/farmbench/engine/livestock-tick.ts:658-681` are dead code. (MC-05)
- **Feed-path copper has no safety settlement.** Feeding `mineral-mix` to a sheep through `feed` applies a flat −12 health and a 0.5 value factor but books **no treatment, no vet bill, and no withdrawal**. Probe: after that feed, `herd.treatments` was undefined and `readiness.herdCare` was empty, so `manage_livestock` `sell` would not be gated. The same copper mistake through `minerals` is fully settled (Stage 3/4). This lets an agent sidestep copper withdrawal by "feeding" the mineral bag. (MC-06)
- **`moldRisk` is not in the published tool schema** (`src/farmbench/tools/input-schema-fallbacks.ts`), though the dispatcher accepts it. See Stage 6 / MC-07.

## Exact fixes

1. Make the Night hazard path reachable: either add catalog feed products whose ids match `feedHazard`'s recognized ingredients (e.g. a `moldy-grain` lot with a `moldRisk` seam), or change `feedHazard` to key off a lot hazard field (e.g. `lot.qualityFlags`/`moldRisk`) rather than hard-coded ingredient strings. Prefer the latter so existing SKUs can be flagged by inspection. (`src/farmbench/engine/livestock-depth.ts:193`, `src/farmbench/engine/livestock-tick.ts:658`)
2. Route feed-path copper through the same settlement as dosing: when `assessFeedHazard(...).code === 'COPPER_TOXICITY'`, call `assessCopperPoisoning`/`applyCopperPoisoning` (or at minimum `recordTreatment` with the 28-day withdrawal) so sale gating and vet cost are consistent (`src/farmbench/tools/livestock/registry-livestock.ts:372-382`).
3. Add `moldRisk` and `abruptSwitch` to `COMMON_TOOL_ARG_KEYS` or `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.ts` so native callers can express feed-hazard arguments.
