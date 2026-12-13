# river_surface_right findings and fixes

All findings **source-verified**; no runtime probe.

## RS-01 (High) - Surface drought cutoff is not applied to an already-held right

- **Where:** `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90) computes the surface cutoff `0.35 + (1 − reliability)·0.5` = 0.475 for this source; `src/farmbench/engine/water-rights.ts#wellCapacityMm` (286-301) instead applies `1 − 0.25·severity` to every right, and both `#checkIrrigationFeasibility` (735-760) and `#applyIrrigateCompletion` (1747-1758) use it.
- **Why:** at severity ≥ 0.475 the catalog and `get_water_status` say the river is unavailable (0) and a purchase is refused, but a right already held still delivers 75% of 315 LPM at severity 1. The source's defining drought sensitivity is a selection/purchase gate only.
- **Fix:** persist the source type on the well/right and scale deliverable capacity by `waterSourceDroughtAvailability` for the right's source type in feasibility and settlement (or store an `availabilityFactor` on the right when the drought state changes).
- **Positive regression:** at severity 1, a held river right is refused or delivers zero, matching `get_water_status`, while a well right still delivers at 75%.
- **Negative regression:** at severity 0 both sources deliver their full capacity and the energy ledger is unchanged.

## RS-02 (Medium) - A free implicit well bypasses the surface right

- **Where:** `src/farmbench/engine/water-rights.ts#ensureFieldWater` (180-216), `#defaultRight` (142-154), `#defaultWell` (157-166).
- **Why:** on `home_yard`/`irrigation_pivot` parcels a 25 ML / 3,000 LPM well right appears without a purchase or ledger posting, so the catalog river (420 LPM, 75% reliability) is never the default and buying it after first use is a downgrade.
- **Fix:** seed the implicit right from the parcel's catalog source (surface for `irrigation_pivot`, domestic well for `home_yard`) or require the purchase and cap the implicit stock-water well.
- **Positive regression:** a pivot parcel's opening right is the river source with the catalog tariff.
- **Negative regression:** a parcel with no features still needs a purchased right.

## RS-03 (Low) - Energy economics are negligible

- **Where:** `water.json` (0.9 kWh/ML, 11¢/kWh), `water-rights.ts#irrigationEnergyKwh` (793-806), `#DEFAULT_PUMP_EFFICIENCY` (91).
- **Why:** 0.9/0.65×11 ≈ 15.2¢/ML ≈ 0.06¢/acre-mm, so the energy cash term cannot influence a decision; the right price (282,000-362,000¢/yr) dominates. Provenance is `estimate`/`low`.
- **Fix:** recalibrate the source's energy intensity against a pumping-head figure or state the low figure explicitly in the catalog provenance.
- **Positive regression:** energy cost per acre-mm matches a published pump curve.
- **Negative regression:** the tariff lookup and integer-cent posting are unchanged.

## RS-04 (Low) - Documentation drift on advisory-reader status

- **Where:** the prompt's "no production callers" note vs `src/farmbench/tools/registry/observability.ts` (637), `src/farmbench/engine/water-operations.ts` (456), `src/farmbench/tools/registry/water-operations.ts` (378); `yield.ts#waterStressFactor` (confirmed advisory).
- **Why:** `fieldWaterBudgetView` and `frostGuardActiveOn` are live; only `waterStressFactor` is advisory. A doc labelling live readers dead misleads the next auditor.
- **Fix:** update the docs to list the callers; keep `waterStressFactor` marked advisory.
- **Positive regression:** the doc's caller list matches grep.
- **Negative regression:** no code change.
