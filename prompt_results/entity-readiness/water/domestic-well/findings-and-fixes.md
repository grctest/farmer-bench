# Findings and fixes — domestic well

Re-derived from commit `04d291f4c`.

## WATER-A — High [source-verified] — free implicit well bypasses the priced domestic well

- Where: `src/farmbench/engine/water-rights.ts#ensureFieldWater` (191-227) creates `#defaultRight` (25 ML, sourceType `well`) and `#defaultWell` (3,000 LPM, efficiency 0.65, 100 condition) for any parcel with `irrigation_pivot`/`home_yard`; `DEFAULT_WELL_FLOW_LPM = 3_000`, `DEFAULT_ANNUAL_LIMIT_ML = 25`.
- Why: the catalog domestic well is 150 LPM with 92% reliability and a purchase price, so it is strictly dominated. An agent can irrigate without ever buying a source (prompt DW-01/RS-02).
- Fix: require a purchased right (no free default well), or make the default a small baseline with an expiry and a status notice.
- Positive regression: a fresh irrigable field with no purchase rejects irrigation with `NO_WATER_RIGHT`.
- Negative regression: a purchased right keeps its catalog flow and limit.

## WATER-B — Medium [source-verified] — re-purchase resets annual usage

- Where: `water-rights.ts#acquireWaterRight` sets `usedMl: 0` and replaces the right with the same id.
- Why: re-buying can reset the annual limit (prompt WRA-02).
- Fix: preserve `usedMl` when replacing the same id within a year, or reject a second purchase.
- Positive regression: a second purchase cannot exceed the annual limit.
- Negative regression: a new field's first purchase starts at zero.

## WATER-C — Medium [source-verified] — surface drought cutoff is not applied to a held right

- Where: `catalog/water.ts#waterSourceDroughtAvailability` is used at purchase/selection; `water-rights.ts#checkIrrigationFeasibility`/`#applyIrrigateCompletion` apply only the well capacity cut.
- Why: a surface right keeps full volume in a drought that should cut it to zero (prompt RS-01/IEW-01).
- Fix: persist the source type/reliability on the right (already partially there) and apply availability in feasibility and settlement.
- Positive regression: a surface right under severe drought refuses irrigation with a specific code.
- Negative regression: a well still gets the documented 25% cut.

## WATER-D — Medium [source-verified] — right expiry/acres not observable before they bite

- Where: `ensureFieldWater` returns undefined on expiry; `fieldWaterBudgetView` does not publish expiry.
- Fix: publish expiry and acres in the budget view with a deadline.
- Positive regression: an expiring right raises a deadline alert.
- Negative regression: a valid right shows no alert.

## WATER-E — Low [source-verified] — energy is economically negligible

- Where: `irrigationEnergyCostCents` at 1.8 kWh/ML and 12¢/kWh (prompt IEW-02).
- Why: the cost is real but tiny relative to right purchase and yield effects; report it without treating it as the driver.
- Fix: none required; keep the disclosure.

## WATER-F / WATER-G

- `yield.ts#waterStressFactor` is advisory with no production caller; `soil.ts#waterStress` is the live yield path (WATER-F, Low doc clarity).
- `fieldWaterBudgetView` is a live observability reader, not a gate (WATER-G, consistent with docs).
- A no-op `acres` argument on water tools is a Low schema drift (prompt WF-01).

## Economics

Not verifiable: no authorized fixed-seed run, and the free default well dominates this source.
