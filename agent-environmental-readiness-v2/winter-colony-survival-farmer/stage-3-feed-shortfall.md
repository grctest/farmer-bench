# Stage 3 — Feed shortfall

**Prompt requirement:** does running out of feed actually kill or weaken colonies, and does `beeFeedTicksRemaining` drive starvation loss?

## What works

- Winter ration is now calibrated: `calibratedWinterRationKg()` ≈ 27.2 kg/hive (`calibrated-livestock.ts:323-325`), spread over `winterPhaseCount = (365 - nectarDays) * 4` ticks (`bees.ts:712-716,1078-1102`). Honey is consumed first, then syrup; any remainder accumulates in `winterFeedDeficitKg`.
- Deficit settlement runs at **both** window ends — `day === 365 && night` (autumn Sep–Dec) and `day === nectar_season_start_day && night` (spring Jan–Feb) — applying `health -= shortfallFraction * 100` and `population *= (1 - shortfallFraction)` (`bees-winter-storage.ts:53-67`). A full ration shortfall can drive health/population to zero, so starvation can kill.
- A per-tick starvation path is live: when `beeFeedTicksRemaining <= 0` in winter and `starvationTicks < WINTER_STARVATION_GRACE_TICKS` (28), health loses 0.25/tick and population ×0.998 (`bees.ts:55-58`; `bees-winter-storage.ts:69-85`). This closes the prior "ETA is notice-only" gap.
- `manage_bees feed` consumes a real `sugar-syrup` lot, posts an `apiary`/`inventory` ledger entry, and raises `syrupReserveKg` and `syrupReserveValueCents` (`tools/livestock/registry-livestock-bees-actions.ts:235-369`).
- `beeFeedTicksRemaining` is `floor(reserveKg / dailyFeedKg)` (`operational-rule-helpers.ts:77-92`), used by both the tick (`bees-winter-storage.ts:70-73`) and the feed handler (`:338-342`) and published in observation/quality.

## What is broken / missing for an AI agent

- **Two ration bases disagree.** The tick uses `calibratedRationKg / winterPhaseCount * 4` (`bees.ts:1079`, `bees-winter-storage.ts:69`), while `manage_bees feed` uses `winter_feed_target_kg = 15` from `catalog/data/apiary/apiary.json:19` (`registry-livestock-bees-actions.ts:323-337`). The feed tool's `feedEtaTicks` is ~1.8× larger than observation's, so an agent sizing a pre-winter purchase from the tool systematically under-feeds.
- The starvation grace counter resets at each window settlement (`bees-winter-storage.ts:66`), so a colony that starves for 28 ticks immediately before the day-365 close gets a fresh grace budget after the reset; repeated starvation can be spread across windows without extra consequence beyond the direct penalties.
- `winterFeedDeficitKg` is zeroed at the loss draw (stage 2), so feed shortage does not increase calibrated winter loss.
- `get_apiary_quality` does not show `syrupReserveKg`/`winterFeedDeficitKg` (stage 1), limiting pre-winter planning through the named tool.

## How to fix

1. Replace `winter_feed_target_kg` in `manageBeesFeed` with `calibratedWinterRationKg()` (import from `calibrated-livestock.ts`) and remove the duplicate `nectarDays` formula so feed ETA has a single source (`registry-livestock-bees-actions.ts:321-342`).
2. Publish both `rationKg` and `deficitKg` in `apiaryQuality()` and in the `apiary:feed` alert, with a concrete `quantityKg` computed from the calibrated ration.
3. Preserve `starvationTicks` across the window settlement or make the grace budget once-per-colony-year.
4. Add a two-window seed-1 test: a fully fed colony loses no winter population; a starved colony weakens in <7 days and suffers higher day-365 loss.
