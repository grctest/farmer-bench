# irrigation_window_and_energy findings and fixes

All findings **source-verified**; no runtime probe.

## IEW-01 (Medium) - Source-specific drought cut does not reach the irrigation decision

- **Where:** `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90) is the source cut used by selection/status/purchase; `src/farmbench/engine/water-rights.ts#wellCapacityMm` (286-301) applies only `1 − 0.25·severity` and is what `#checkIrrigationFeasibility` (735-760) and `#applyIrrigateCompletion` (1747-1758) use.
- **Why:** for a surface right the catalog says zero availability above severity 0.475, but the scheduled pass still gets 75% capacity at severity 1. The window/energy loop prices water from a source whose published drought state is not enforced.
- **Fix:** apply the source-type availability factor in feasibility and settlement (persist the source type or an availability factor on the right).
- **Positive regression:** at severity 1, a surface right schedules nothing while a well right schedules 75%.
- **Negative regression:** severity 0 is unchanged for both.

## IEW-02 (Low) - Energy is economically negligible at the published rates

- **Where:** `src/farmbench/catalog/data/water/water.json` (energy 1.8/0.9 kWh/ML, 12/11¢/kWh); `water-rights.ts#irrigationEnergyKwh` (793-806), `#DEFAULT_PUMP_EFFICIENCY` (91).
- **Why:** with 0.65 efficiency the settled cost is ≈33¢/ML (well) and ≈15¢/ML (surface), i.e. fractions of a cent per acre-mm, so the "energy" half of the entity cannot influence a decision. Provenance is `estimate`/`low`.
- **Fix:** recalibrate the energy intensity against a pumping-head curve or annotate the low-confidence basis in the catalog.
- **Positive regression:** a published kWh/ML figure is reproducible from head and flow.
- **Negative regression:** the tariff lookup and integer-cent posting are unchanged.

## IEW-03 (Low) - Documentation drift on advisory-reader status

- **Where:** prompt notes vs `src/farmbench/tools/registry/observability.ts` (637), `src/farmbench/engine/water-operations.ts` (456); `src/farmbench/engine/yield.ts#waterStressFactor`.
- **Why:** `fieldWaterBudgetView` and `frostGuardActiveOn` have production callers; only `waterStressFactor` is advisory.
- **Fix:** correct the docs.
- **Positive regression:** the doc matches grep.
- **Negative regression:** no code change.
