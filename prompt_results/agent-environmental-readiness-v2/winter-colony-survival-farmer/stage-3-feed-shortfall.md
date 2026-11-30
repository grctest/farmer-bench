# Stage 3 — Feed shortfall (winter-colony-survival farmer)

**Purpose.** Does running out of feed actually kill or weaken colonies (day-60 ration penalty, `beeFeedTicksRemaining`)?

## What works

Catalog `winter_feed_target_kg=15` (`apiary.json:19`) is the single ration basis via `winterFeedRationKg` (`bees.ts:86-92`). Outside nectar season the tick consumes honey then syrup and accumulates `winterFeedDeficitKg` (`bees.ts:1245-1273`). `settleApiaryWinterAndStorage` assesses the deficit at day 365 Night and at nectar-season start (subtracting `shortfallFraction * 100` health and proportional population), then drives starvation ticks while `beeFeedTicksRemaining <= 0` (`bees-winter-storage.ts:56-88`; `beeFeedTicksRemaining` at `operational-rule-helpers.ts:78-92`). Alerts report low feed ETA and sustained dearth (`bees.ts:807-838`). Extra syrup genuinely reduces the winter-loss deficit snapshot (`bees.ts:1270-1273,1387-1393`). `source-verified`; `lat.md/livestock.md#Apiary#Winter ration and honey storage`.

## What is broken / missing

No open finding. Feed shortage is a real health/population debit and raises the winter-loss roll.

## How to fix

No feed-shortfall fix required (F37-04 only improves perception of the reserve quantities).

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Day-365/start ration penalty + starvation ticks live. Works. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the calibrated survivor curve is still advisory and the day-1 queen checkpoint preempts orientation.
