# Stage 3 — Fuel burn

Question: does the generator burn fuel nightly and actually keep power on?

## What works

- **source-verified** `src/farmbench/engine/power-system.ts#advancePowerNight`
  (power-system.ts:361-434) is called at the end of every Night pass from
  `runNightAutomations` (automation.ts:859). It decrements `outageDaysRemaining`, burns
  `generatorNightFuelLitres(generatorKw, fuelL)` only when the generator is usable, posts a
  balanced `utilities` debit / `cash` credit priced by `fuelDeliveryCostCents`, restores
  `gridUp` and clears `cause` at zero, and emits a once-per-day `OUTAGE_FUEL_EXHAUSTED`
  notice with `enablingTool: 'refuel_generator'`.
- **source-verified** `powerAvailable` (power-system.ts:233-242) is true with no power seam
  or a live grid; during an outage it requires a usable generator whose
  condition-adjusted kW covers `installedAutomationLoadKw`.
- **source-verified** a failed generator infrastructure asset disables backup through
  `generatorInfrastructureFactor` (power-system.ts:125-136), and selling the automation
  generator clears capacity, fuel and the transfer switch (`sellAutomationAsset`,
  `automation-assets.ts:552-619`). Lat.md `machinery-labor#Automation and energy entities`
  documents that clearing.
- **source-verified** `refuel_generator` (`infrastructure.ts:754-841`) posts the delivered
  fuel cost and raises the reserve; it is registered and reachable in `M/A/E`.

## Gaps

- **source-verified** burn still ignores the actual load. `generatorBurnForNight(generatorKw)`
  (power-system.ts:332-338) is `max(1, 0.05 × generatorKw)`; `advancePowerNight` passes only
  `power.generatorKw` (power-system.ts:372-374). A 20 kW unit carrying a 0.5 kW camera load
  burns the same litre as one carrying 27.5 kW.
- **source-verified** fuel is charged twice per litre. `refuel_generator` debits
  `fuel_expense`/credits `cash` for the delivered litres (`infrastructure.ts:788-815`), and
  every carried outage night again debits `utilities`/credits `cash` for the same litres
  (power-system.ts:372-391). There is no fuel inventory asset between the two postings.
- **source-verified** the reserve readout contradicts the burn model.
  `generatorReserveHoursForState` (power-system.ts:173-179) is `fuelL / loadKw`; the pinned
  test (`tests/unit/engine/enh-power-continuity.test.ts:118-126`) asserts 100 L / 3.5 kW ≈
  28.6 "hours". With the real burn of 1 L/night at 20 kW the same tank lasts 100 nights. The
  web client then divides by 24 to display 1.2 nights (`src/_astro/src/game/power-plan.ts:131-137`).
  With zero load the function returns 0 "hours" even though backup is unlimited.
- **source-verified** generator registration is a repeatable, stacking capacity source:
  `register_infrastructure_asset` installs `GENERATOR_REGISTRATION_KW` (20) and
  `GENERATOR_REGISTRATION_FUEL_L` (100) for 100,000 cents per call
  (`infrastructure.ts:183,229-236`; power-system.ts:103-104), and `installGenerator` adds to
  prior capacity/fuel (power-system.ts:477-521). `addInfrastructureAsset` only refuses a
  duplicate id (infrastructure-assets.ts:745-747), so up to `MAX_INFRASTRUCTURE_ASSETS`
  (100) generators can be stacked. The automation generator costs 2,800,000 cents for the
  same 20 kW plus 200 L (`automation-profiles.ts:141-153`) — a 28× price gap.
- **source-verified** `generatorNightFuelLitres` rounds up
  (`max(1, ceil(min(burn, fuelL)))`, power-system.ts:347-354), so 0.5 L remaining is billed
  as a whole litre.
- **source-verified** any failed generator zeroes the whole backup factor
  (`generators.some(...)` in `generatorInfrastructureFactor`), even if a spare generator is
  healthy.

## Fix

- `generatorBurnForNight`: burn on `min(generatorKw, installedAutomationLoadKw)` with the
  one-litre floor, so cost tracks work done.
- Move the delivered-fuel debit to a fuel inventory asset at refuel, and expense from that
  asset at burn (or drop the nightly cash posting); never cash-charge the same litre twice.
- Replace `generatorReserveHoursForState` with `nightsRemaining = fuelL /
  generatorNightFuelLitres(...)` (or derive hours from it with a published hours-per-night),
  and report an explicit "unlimited at zero load" marker instead of 0.
- Make generator capacity single-sourced: derive kW/fuel from the installed generator
  records instead of additively installing at both registration and purchase; cap one
  generator per farm (or price registration from the same profile).
- `generatorInfrastructureFactor`: use the best healthy generator, not "any failed".
