# Stage 5 — Varroa carryover

**Prompt requirement:** does mite pressure entering winter compound overwinter losses?

## What works

- Mite growth is **seasonal** and wired: `miteGrowth = rules.daily_mite_growth * varroaSeasonFactor(day, wx.tMaxC) * MITE_SEASONAL_GAIN / 4` (`src/farmbench/engine/bees.ts:963-967`), with `MITE_SEASONAL_GAIN = 16` (`:52`), `varroaSeasonFactor` peaking near day 190 with a winter floor of 0.08 (`src/farmbench/engine/apiary-quality.ts:48-54,88-99`). Live weather temperature modulates the factor.
- Growth no longer self-arrests: `healthFeedback = max(MITE_GROWTH_HEALTH_FLOOR=0.15, 1 - healthPct/100)` (`bees.ts:291-298`; `apiary-quality.ts:54`). A read-only seed-1 weather probe of the live formula gives an untreated colony ~0.41 mites by day 365 (alert >0.4 at day ~287), versus ~0.10 in the prior flat/growth-arresting model.
- Mites compound winter loss: `winterLossFraction` adds `0.25 * miteLevel` to the 0.30 base (`calibrated-livestock.ts:374-377`), so ~0.41 mites raises the day-365 loss draw from 0.30 to ~0.40 (`bees.ts:1211-1218`). This is a real, live carryover edge.
- Treatment is functional: `manage_bees treat` consumes a dose, applies calibrated cost/efficacy reporting, sets `miteTreatment` and a 56-day withdrawal (`registry-livestock-bees-actions.ts:405-670`), and the tick applies 83% immediate knockdown at 2 days and 92% cumulative at 42 days (`bees.ts:1040-1074`).
- Alerts are forward-looking: `apiary:mite` fires when mites >0.25 **or** `varroaSeason >= 0.7`, naming `manage_bees action:treat` (`bees.ts:636-645`); observation publishes `varroaSeasonFactor` (`observe-views.ts:1500`).

## What is broken / missing for an AI agent

- The health-damage gate `MITE_HEALTH_DEBIT_THRESHOLD = 0.5` (`src/farmbench/engine/bees-mite-constants.ts:4`) is still **unreachable** in a fixed-seed 365-day year: the same seed-1 probe ends at 0.411 with health 100, so uncontrolled mites never weaken a colony or cut honey gain directly. Their only consequence is the winter-loss share and the forced-treatment/withdrawal costs.
- `CALIBRATED_APIARY.varroaTreatmentCentsPerHive/EfficacyPct/WithdrawalDays` (`calibrated-livestock.ts:288-290`) are now partly load-bearing (cost/efficacy in `manageBeesTreat`), but the tick's knockdown still uses the low-confidence catalog 0.83/0.92 (`apiary.json:22-23`) while the tool reports the calibrated 0.875 midpoint (`registry-livestock-bees-actions.ts:511-513,651`) — inconsistent feedback.
- Treating after the `apiary:mite` alert (day ~287) imposes a 56-day withdrawal that runs past year end, so the player's only rational late-season move is to accept mite carryover; the timing game exists but is narrow.
- No bee-specific counterfactual proves treating beats neglect on NAV (see stage 7).

## How to fix

1. Raise `MITE_SEASONAL_GAIN` or lower the health-debit threshold (or add a winter-carry multiplier that keeps summer growth) so an untreated seed-1 hive crosses 0.5 by late summer; keep treatment enough to stay below it.
2. Make the tick use the same calibrated efficacy the tool reports, or report the catalog efficacy in the tool result.
3. Open the treatment window earlier by exposing a predicted-threshold-day alert keyed to `varroaSeasonFactor` and the current trajectory, not just the 0.7 band.
4. Add a treated-vs-neglected seed-1 counterfactual asserting lower winter survivors and lower terminal NAV in the neglected arm.
