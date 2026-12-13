# domestic_well findings and fixes

All findings **source-verified**; no runtime probe.

## DW-01 (Medium) - A free implicit well bypasses the domestic well and outclasses it

- **Where:** `src/farmbench/engine/water-rights.ts#ensureFieldWater` (180-216) creates `WR-<fieldId>` + `WELL-<fieldId>` on any `home_yard`/`irrigation_pivot` parcel when none exists; `#defaultRight` (142-154) grants 25 ML with no expiry; `#defaultWell` (157-166) grants 3,000 LPM, 0.65 efficiency, 1.8 kWh/ML with no ledger posting. `src/farmbench/tools/registry/water.ts#parityWellCapacityLpm` (57-88) treats an existing well as the baseline.
- **Why:** the catalog `domestic_well` is 150 LPM (138 after reliability). The implicit farmstead well is 21.7x larger and free, so the audited source is never the well an agent actually uses on supported parcels, and buying it after first use is a 3,000→138 downgrade for cash.
- **Fix:** seed the implicit farmstead right/well from the catalog `domestic_well` (capacity 138, catalog tariff) at scenario construction, or require `buy_water_right` for any irrigation capacity above stock water and cap the implicit well at the domestic flow.
- **Positive regression:** on `home_place_40`, `get_water_status` before any irrigation already shows a `WR-F-001` right with 138 LPM and the domestic tariff, and buying `domestic_well` is never a capacity downgrade.
- **Negative regression:** a parcel without features still gets `NO_WATER_RIGHT` until a right is purchased.

## DW-02 (Low) - Capacity downgrade is allowed by default

- **Where:** `src/farmbench/tools/registry/water.ts` (424-440, 497-512).
- **Why:** the regression refusal requires `allowCapacityRegression: false`; the default purchase is accepted with only a warning.
- **Fix:** refuse a regression by default and require `allowCapacityRegression: true` to proceed, or do not replace a higher capacity well.
- **Positive regression:** buying a lower-flow source over an existing higher well returns `VALIDATION_ERROR` with the prior capacity.
- **Negative regression:** a first purchase (no prior well) is unaffected.

## DW-03 (Low) - Documentation drift on advisory-reader status

- **Where:** prompt notes vs `src/farmbench/tools/registry/observability.ts` (637), `src/farmbench/engine/water-operations.ts` (456), `src/farmbench/tools/registry/water-operations.ts` (378), `src/farmbench/engine/yield.ts#waterStressFactor`.
- **Why:** `fieldWaterBudgetView` and `frostGuardActiveOn` are claimed to have no production callers, but both are called; `yield.ts#waterStressFactor` is correctly advisory. A doc saying "dead" for live readers misleads the next auditor.
- **Fix:** update the docs to name the live callers; keep `waterStressFactor` labelled advisory.
- **Positive regression:** the doc's caller list matches grep.
- **Negative regression:** no code change, so behavior is unchanged.
