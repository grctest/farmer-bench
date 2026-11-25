# Stage 4 — Queen failure

**Prompt requirement:** does queenless population loss apply and does `manage_bees requeen` really recover a failed queen?

## What works

- Queen failure now rolls at **three** seasonal checkpoints `[1, 120, 240]` rather than a day-1-only draw, with per-checkpoint probability `1 - (1 - annual_queen_failure_probability)^(1/3)` (~6.3% each from 17.5%/yr), addressed by seed/year/colony on the `apiary` stream (`src/farmbench/engine/bees.ts:807-829`; `catalog/data/apiary/apiary.json:24`). This closes the prior mid-year-failure gap.
- Queenless colonies accrue elevated population loss `queenlessMortalityRate = 1 - (1 - queenless_population_loss_per_week)^(1/(7*4))` (~1.4%/tick from 7.5%/week) (`bees.ts:830-831,968-971`).
- `manage_bees requeen` is functional: it validates a queenless, living colony, consumes one `requeening` lot, posts a `veterinary`/`inventory` entry, sets `queenStatus: 'recovering'`, `requeenUntilTick = ticks + requeening_recovery_days*4` and `queenPopulationRecoveryCap = starting_population` (`tools/livestock/registry-livestock-bees-actions.ts:672-803`).
- Recovery is no longer inert: the tick flips `recovering → queenright` at the due tick **and** applies per-tick population regrowth while `recovering` (`bees.ts:799-806,1025-1039`); nectar flow requires `queenright` (`bees.ts:952-962`).
- `queenStatus` surfaces in `manage_bees inspect`, `get_apiary_quality` and observation (`registry-livestock-bees.ts:35-55`, `foundation.ts:572`, `observe-views.ts:1456`), and `apiaryAlerts` emits `apiary:queen` with an `enablingTool` (`bees.ts:664-671`).
- Design intent [[lat.md/livestock#Apiary]] and [[lat.md/tool-plumbing#Bees and apiary]] describe requeening as a live handler; that is accurate.

## What is broken / missing for an AI agent

- A late-season failure (e.g. day 240 checkpoint) plus a 25-day recovering window means the colony contributes no nectar and cannot be split before winter; the persona has no faster recovery lever.
- `manageBeesSplit` creates the daughter as `queenless` with no `requeenUntilTick` (`registry-livestock-bees-actions.ts:988-1006`), so every spring split immediately generates another `apiary:queen` alert requiring a purchased queen; this is consistent but easy to miss in a full-season tool loop.
- The queenless-loss rate applies while a colony is `queenless`, but a `recovering` colony still uses the normal mortality branch (`bees.ts:968-971`) — acceptable, but the 25-day window is not modeled as reduced laying beyond the population cap.
- `annual_queen_failure_probability`, `queenless_population_loss_per_week` and `requeening_recovery_days` remain low-confidence catalog estimates (`apiary.json:24-27,32`); the calibrated `queenReplacementCents` band (`calibrated-livestock.ts:292`) is not used for pricing (the requeening lot price is used instead).

## How to fix

1. Price requeening from `calibratedQueenReplacementCents()` (or register the catalog deviation) so the documented band is load-bearing.
2. Add a split alert that bundles the daughter's required queen with `inventoryLotId` guidance, and consider a shorter recovery when the failure occurs inside the nectar season.
3. Add a seed-1 test that a day-240 failure requeened the same phase ends the year with positive population and that an unrequeened queenless colony ends materially weaker.
