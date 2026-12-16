# Findings and fixes - mite seasonality

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. The food-safety residue read consults a phantom apiary-level hold

- Evidence: `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` reads an
  apiary-level hold that no writer sets, while holds are per lot
  (`honeyLotHoldUntilTick` / `lotHoldActive`). The honey-storage prompt's caveat
  records the same defect.
- Impact: mite-treatment withdrawal is enforced at the sale gate via the lot,
  but the readout the agent uses can disagree, so it may sell into a hold (and
  be refused) or skip a sale that is actually clear.
- Fix: derive the apiary block from `lotHoldActive` over honey lots and remove
  the phantom field.

## Medium

### M1. Mite growth is added on top of the same tick's treatment knockdown

- Evidence: `src/farmbench/engine/bees.ts#updateColony` receives `miteGrowth`
  from the seasonal formula while the treatment knockdown is applied in the
  same update, so the net reduction is below the catalog efficacy.
- Fix: apply the knockdown after growth (or zero growth on treatment ticks) and add a test asserting the realized drop equals the published efficacy.

### M2. `predictedThresholdDay` is still null

- Evidence: the apiary projection carries the field but never computes it (prompt caveat).
- Fix: project mite growth forward with `varroaSeasonFactor` over the next 30 days to the 0.5 damage threshold and publish it.

## Low

### L1. Mite alert threshold is season-insensitive

- Fix: scale the alert by the seasonal factor so a January reading warns later than a July one.

### L2. Seasonal constants are not catalog-backed

- Evidence: `VARROA_BROOD_PEAK_DAY`, `VARROA_BROOD_SPREAD_DAYS`, `MITE_SEASONAL_GAIN` are code constants.
- Fix: move them to `apiary.json` with the rest of the mite fields.

## Checked and working

- Mite growth is seasonal (brood-peak Gaussian x thermal factor), not a flat constant.
- Treatment is routed, validated, removes mites, and imposes a withdrawal hold.
- Forced treatment condemns supers and docks standing.
- Mite load drives health damage, honey and winter loss.
- Sale paths gate withdrawal and grade; treatment guard read exists.
