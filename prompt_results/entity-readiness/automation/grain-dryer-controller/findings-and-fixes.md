# Findings and fixes - grain dryer controller

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| GD-F01 | Medium | The automation fallback assigns a gallons-per-bushel-per-point constant to a litres-per-bushel field |

## GD-F01 - Unit mismatch in the fuel-rate fallback (Medium)

- Where: `src/farmbench/engine/automation-effects.ts#autoGrainDrying`:
  `fuelLitresPerBu: state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT`.
  The same fallback elsewhere uses `dryerProvisionalFuelLitresPerBu()` (`src/farmbench/engine/infrastructure-assets.ts:2448-2449`).
- Impact: with no persisted dryer fuel rate, `planDryerBatch` (`src/farmbench/engine/drying.ts`, consumes `fuelLitresPerBu` at ~766/801) receives a gallons value labelled litres (and a per-moisture-point value without the point conversion), so the planned fuel and the ledger charge are wrong by the gallon/litre factor (~3.785) unless the constant happens to be denominated in litres.
- Fix: use `dryerProvisionalFuelLitresPerBu()` (or `DRYER_FUEL_GALLONS_PER_BU_PER_POINT * 3.78541`) for the fallback, matching the storage path.
- Positive regression: with no persisted rate, the automation and `manage_storage` paths compute the same fuel litres for the same lot and moisture drop.
- Negative regression: with a persisted `fuelLitresPerBu`, both paths are bit-identical and unchanged.
