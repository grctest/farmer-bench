# Findings and fixes — irrigation window, stage weights and energy

Re-derived from commit `04d291f4c`.

## WATER-A — High [source-verified] — free default right/well bypasses the source choice

- Where: `src/farmbench/engine/water-rights.ts#ensureFieldWater` (`#defaultRight` 25 ML, `#defaultWell` 3,000 LPM).
- Fix: require a purchase or make the default small/expiring.
- Positive regression: no purchase → `NO_WATER_RIGHT`.
- Negative regression: a purchased source keeps its terms.

## WATER-C — Medium [source-verified] — surface drought cutoff not applied to a held right

- Where: `catalog/water.ts#waterSourceDroughtAvailability` (selection only); no use in `#checkIrrigationFeasibility`/`#applyIrrigateCompletion` (prompt IEW-01).
- Fix: persist source reliability and apply availability at feasibility and settlement.
- Positive regression: severe drought refuses the surface right.
- Negative regression: the well keeps its 25% cut.

## WATER-B — Medium [source-verified] — re-purchase resets annual usage

- Where: `#acquireWaterRight` (`usedMl: 0`).
- Fix: preserve usage or refuse a duplicate purchase.
- Positive regression: the annual limit cannot be reset.
- Negative regression: a first purchase starts at zero.

## WATER-D — Medium [source-verified] — expiry not observable before it bites

- Where: `#fieldWaterBudgetView` omits expiry/acres.
- Fix: publish them with a deadline alert.
- Positive regression: an expiring right raises a deadline.
- Negative regression: a valid right shows no alert.

## WATER-E — Low [source-verified] — energy is economically negligible

- Where: `#irrigationEnergyCostCents` at the published kWh/ML and tariffs (prompt IEW-02).
- Fix: none required; keep the disclosure and do not treat the bill as the decision driver.

## WATER-F / WATER-G

- `yield.ts#waterStressFactor` is advisory; `soil.ts#waterStress` is the live yield path.
- `fieldWaterBudgetView` and `frostGuardActiveOn` are live readers; the doc drift is corrected (prompt IEW-03).

## Economics

Not verifiable: no authorized fixed-seed run.
