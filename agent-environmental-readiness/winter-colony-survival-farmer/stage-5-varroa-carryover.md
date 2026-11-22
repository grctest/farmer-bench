# Stage 5 — Varroa carryover

The persona manages mites before winter expecting carryover to compound losses. Treatment is real and settles cash, but the mite model cannot reach a damaging level under normal play: colony health climbs to 100 within a few days and the mite-growth term is multiplied by `(1 - healthPct/100)`, so mite load stays near its 0.10 starting value all year. Mite pressure entering winter is therefore cosmetic.

## What works

- **Mite treatment is a real, gated, settled action.** `manage_bees action:treat` requires a live colony, no active treatment/withdrawal, and a real `mite-treatment` dose lot; it consumes the dose, posts a balanced `chemical`/`inventory` entry, stores a `MiteTreatmentState`, and sets `honeyWithdrawalUntilTick` from `mite_treatment_days + mite_post_treatment_withdrawal_days` = 42 + 14 = 56 days (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:377-619`; `catalog/data/apiary/apiary.json:20-21`). The catalog price is 800¢/dose (`catalog/data/products/bee_supply.json:21-33`) and the withdrawal matches `CALIBRATED_APIARY.varroaWithdrawalDays = 56` (`calibrated-livestock.ts:290`). Unit tests verify the mutation (`tests/unit/runner/apiary-tools.test.ts:186-277`). [[lat.md/tool-plumbing#Bees and apiary]]
- **Treatment efficacy really applies in the tick.** After 8 ticks the apiary tick applies `mite_immediate_efficacy` (0.83) to the starting mite level; after `mite_treatment_days * 4` ticks it applies `mite_cumulative_efficacy` (0.92) and clears the treatment (`src/farmbench/engine/bees.ts:823-857`; `apiary.json:22-23`). Those values sit inside the calibrated 80–95% band (`calibrated-livestock.ts:289`) even though they are not read from it.
- **Sending supers with treatment has a real cost.** With `force`, honey is condemned, a balanced `losses`/`inventory` posting is created, and buyer standing takes the published 5-point hit via `forcedTreatmentCondemnedKg` / `forcedTreatmentStandingHit` (`registry-livestock-bees-actions.ts:494-595`; `operational-rule-helpers.ts:38-55`). [[lat.md/enterprise-economics#Apiary quality]]
- **The agent sees mite load and an actionable alert.** `miteLevel` is in `ApiaryObservation`, `get_apiary_quality`, and `apiaryAlerts`; above 0.4 the alert names `manage_bees action:treat` and escalates above 0.6 (`bees.ts:552-558`; `observe.ts:218,754`; `foundation.ts:417`). [[lat.md/tools#Observations]]
- **`get_bee_treatment_guard` exposes the rule.** It returns `condemns` from `forcedTreatmentCondemnsLot(supersOn)` and its fallback schema includes `supersOn` (`tools/livestock/bees.ts:7-23`; `tools/input-schema-fallbacks.json`, `tools.get_bee_treatment_guard`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **F-04 — mite growth self-extinguishes.** `updateColony` grows mites by `miteGrowth * (1 - healthPct/100)` (`bees.ts:197-200`) with `miteGrowth = daily_mite_growth / 4 = 0.00025` per tick (`apiary.json:17`; `bees.ts:754`). In the same function, a healthy colony gains **+1 health per tick** (`bees.ts:201-206`), so a colony established at 80% health reaches 100 in ~5 days (20 ticks) and mite growth becomes exactly zero. Total annual drift is ~0.0007–0.001 from 0.10 starting load.
- **No mite threshold is ever crossed.** The alert threshold is 0.4 (`bees.ts:552-558`) and the health-debit branch requires `miteLevel > 0.5` (`bees.ts:204-205`). Neither is reachable from the seeded 0.10 starting level (`apiary.json:13`) under production dynamics. Consequently Varroa never componds winter loss and treatment cannot change survival, honey, or NAV.
- **`get_bee_treatment_guard` is not a state read.** It echoes the caller's `supersOn` boolean (`tools/livestock/bees.ts:16-20`) rather than checking `entry.colony.honeyKg` or `honeyWithdrawalUntilTick`; an agent cannot use it to discover whether supers are actually on.
- **Calibrated economics unread.** `CALIBRATED_APIARY.varroaTreatmentCentsPerHive = 800` and `varroaEfficacyPct = {80,95}` (`calibrated-livestock.ts:288-289`) have no production reader; the values come from the low-confidence catalog (`apiary.json:32`). Spring treatment timing has no rule tying it to winter entry (e.g., no "treat before day 240" alert).

## How to fix

- Change mite growth to a seasonally scaled, health-independent term (or one that only slows below a floor), e.g. use `rules.daily_mite_growth` directly with a winter-carry multiplier, and cap health at a realistic plateau rather than +1/tick. Add a seeded test that an untreated colony crosses 0.4 mites by day 200 and that a treated colony stays below the 0.5 health-loss gate.
- Make the mite alert fire on a trajectory ("mite load trending to overwinter threshold") rather than only at 0.4, and include the day-of-year and an `enablingTool` hint naming `order_input product:'mite-treatment'` when no dose lot exists.
- Turn `get_bee_treatment_guard` into a state-aware read keyed by `colonyId`, returning real `honeyKg`, `miteLevel`, `honeyWithdrawalUntilTick`, and `condemns` computed from state.
- Wire `varroaTreatmentCentsPerHive` / `varroaEfficacyPct` into the tool or a catalog check so calibration is load-bearing, and add a "treat before winter" alert keyed to `nectar_season_end_day` (day 240).

## Evidence

Source-verified: `bees.ts:197-200,201-206,552-558,754,823-857`; `registry-livestock-bees-actions.ts:377-619`; `operational-rule-helpers.ts:38-55`; `tools/livestock/bees.ts:7-23`; `apiary.json:13,17,20-23,32`; `bee_supply.json:21-33`; `calibrated-livestock.ts:288-290`; `observe.ts:218,754`; `foundation.ts:417`; `tests/unit/runner/apiary-tools.test.ts:186-277`. Runtime probe unavailable (environment EIO), see folder README.
