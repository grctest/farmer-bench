# Stage 4 - Conversion

Question: does `convertFieldToEnergy` turn sunlight into energy capacity as a real state change?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **One tool, one closed schema.** `convert_field_to_energy` (order 131, phase `M/A/E`, domain `markets`) declares `technology` (enum solar/wind), `fieldId`/`field_id`, `acres` and `dry_run`, requires `technology` plus one field id (`src/farmbench/tools/registry/diversification.ts:190-231`).
- **The engine mutation is real.** `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:638-797`):
  - refuses an unknown field, an occupied field (`FIELD_HAS_CROP`, enabling `terminate_crop`), an already-converted field, more than `MAX_ENERGY_SITES` (20) or insufficient cash;
  - posts a once-keyed capital debit to `equipment` / credit `cash` (lines 713-725) and a once-keyed 10% decommission payable (lines 726-740);
  - adds a structure with `condition: 100` and 60% resale basis (lines 752-765), sets `field.energyUse` (lines 744-751) and appends an `EnergySite` with `capacityKw = round(acres * capacityKwPerAcre)`, `performanceRatio` 0.8 for solar, `installedDay`, capital and annual revenue (lines 687-706).
- **The field really stops cropping.** Agronomy skips fields with `energyUse` set (`src/farmbench/engine/agronomy.ts:1296-1306`), and grazing/transplant/perennial paths refuse them (`src/farmbench/engine/housing.ts:604-607`, `src/farmbench/engine/transplants.ts:384`).
- **Capacity is radiation-ready:** solar capacity is 12 kW/acre at 0.8 PR (`ENERGY_METER_PROFILES`, `src/farmbench/engine/diversified-enterprises.ts:97-103`), so metered kWh = `12 * 0.8 * solarMj / 3.6` per acre-day (`energyKwhForDay`, lines 110-120).

## What is broken or missing

1. **The conversion is NAV-negative at the moment it is made, and the tool's `navDeltaCents` hides part of it.** Structure resale 60% + decommission 10% means immediate NAV change is `-450,000` c/acre for solar; the reported `navDeltaCents` adds one unbooked year of annual revenue and reports `-330,000` (`src/farmbench/engine/diversified-enterprises.ts:384-398,791`). SR-06.
2. **No solar-specific conversion effect.** Capacity is a flat kW/acre and PR; panel orientation, shading, tilt or radiation exposure are not inputs (`ENERGY_METER_PROFILES`, lines 97-103). The only site-specific factor later is structure condition (`energyCapacityFactor` at settlement). Fine for scope, but means "conversion" does not depend on sunlight at all - only settlement does.
3. **Staged acreage is silently clamped.** `acres` above the field size or below 1 is clamped by `energyConversionQuote` (`src/farmbench/engine/diversified-enterprises.ts:197-203`) without an error or an `ignored` note; the result only carries `staged: acres !== undefined && convertedAcres < field.acres` (line 789).
4. **No enabling readout of the per-acre annual revenue against the anchor.** The quote uses `ENERGY_ECONOMICS`, not the metered expectation (see [3-calibration.md](3-calibration.md)).

## Fixes

- Recompute `navDeltaCents` as the booked step (`resale + decommission - capital`) or rename it; publish the first-year revenue separately as a projection.
- Return an explicit `acresClamped: { requested, converted, fieldAcres }` instead of a silent clamp.
- Derive the metered annual expectation from `capacityKwPerAcre * performanceRatio * 365 * AMES_ANCHOR.solarMjPerM2PerDay / 3.6` and show it next to the flat `annualRevenueCents` so the agent sees whether the contract is above or below physics.
