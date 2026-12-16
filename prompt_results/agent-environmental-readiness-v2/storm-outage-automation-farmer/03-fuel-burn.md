# Stage 3 — Fuel burn

Question: does the generator burn fuel nightly and actually keep power on?

## What works

- **source-verified** `src/farmbench/engine/power-system.ts#advancePowerNight` decrements
  `outageDaysRemaining`, burns `generatorNightFuelLitres(generatorKw, fuelL)` only when the
  generator is usable (`generatorUsable`), posts a `utilities`/`cash` ledger debit priced by
  `fuelDeliveryCostCents`, restores `gridUp` at zero remaining days, and emits a
  once-per-day `OUTAGE_FUEL_EXHAUSTED` notice with `enablingTool: 'refuel_generator'`.
- **source-verified** `powerAvailable` is true with no power seam or a live grid; during an
  outage it requires a usable generator whose condition-adjusted kW covers
  `installedAutomationLoadKw`.
- **source-verified** a failed generator infrastructure asset (condition ≤ 20) disables backup
  via `generatorInfrastructureFactor`, and selling the generator asset clears capacity,
  fuel and transfer switch (`sellAutomationAsset`, lat.md `machinery-labor#Automation`).

## Gaps

- Fuel is consumed at the generator's rated kW, not the actual load; a 20 kW unit burns the
  same carrying a 1 kW load. `generatorBurnForNight` uses `generatorKw` only.
- No fuel quality/water contamination effect on the power seam (the machinery fuel path has
  one; the generator reserve is a plain litre count).

## Fix

- `src/farmbench/engine/power-system.ts#generatorBurnForNight`: take the min of generator
  rating and installed load (with a floor), so burn tracks work done.
