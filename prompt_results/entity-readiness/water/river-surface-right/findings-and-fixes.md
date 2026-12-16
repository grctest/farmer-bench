# Findings and fixes — river surface right

Re-derived from commit `04d291f4c`.

## WATER-A — High [source-verified] — free implicit well bypasses the surface right

- Where: `src/farmbench/engine/water-rights.ts#ensureFieldWater` creates a default 25 ML right and 3,000 LPM well for any irrigable parcel.
- Why: no purchase is needed; the surface right's 80 ML advantage is optional (prompt RS-02).
- Fix: require a purchased right, or make the default small and expiring.
- Positive regression: no purchase → `NO_WATER_RIGHT`.
- Negative regression: a purchased surface right keeps 80 ML.

## WATER-B — Medium [source-verified] — re-purchase resets annual usage

- Where: `#acquireWaterRight` (`usedMl: 0`, same id replaced).
- Fix: preserve `usedMl` or refuse a second purchase in the year.
- Positive regression: usage cannot be reset by re-buying.
- Negative regression: a first purchase starts at zero.

## WATER-C — Medium [source-verified] — surface drought cutoff not applied to a held right

- Where: `catalog/water.ts#waterSourceDroughtAvailability` at purchase/selection only; `water-rights.ts#checkIrrigationFeasibility`/`#applyIrrigateCompletion` do not consult it.
- Why: at severity ≥ 0.475 this source should be unavailable, but a held right still delivers (prompt RS-01/IEW-01).
- Fix: persist reliability/source type and apply availability in feasibility and settlement.
- Positive regression: severe drought refuses the surface right with a specific code.
- Negative regression: the well keeps its documented 25% cut.

## WATER-D — Medium [source-verified] — right expiry not observable before it bites

- Where: `ensureFieldWater` returns undefined on expiry; the budget view omits expiry/acres.
- Fix: publish expiry/acres with a deadline alert.
- Positive regression: an expiring right raises a deadline.
- Negative regression: a valid right shows no alert.

## WATER-E / WATER-F

- Energy at 0.9 kWh/ML and 11¢/kWh is economically small (Low; prompt IEW-02).
- `yield.ts#waterStressFactor` is advisory; `soil.ts#waterStress` is live (Low doc clarity).

## Economics

Not verifiable: no authorized fixed-seed run.
