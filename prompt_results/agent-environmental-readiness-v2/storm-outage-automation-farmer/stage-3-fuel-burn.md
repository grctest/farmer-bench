# Stage 3 — Fuel burn

Question: does the generator burn fuel nightly and actually keep power on?

## Design intent

`lat.md/land-water.md#Farm utilities`: the outage burns fuel nightly and stops automation until supply returns; `lat.md/machinery-labor.md#Fuel and logistics` prices delivered fuel.

## What works

- `src/farmbench/engine/power-system.ts#generatorBurnForNight` (`:141-147`) derives burn from installed kW (`GENERATOR_BURN_L_PER_KW_NIGHT = 0.05`, `:38`, with a 1 L floor); `#generatorNightFuelLitres` (`:156-163`) rounds to whole litres actually charged.
- `#advancePowerNight` (`:170-220`) decrements the countdown, burns fuel only when `generatorUsable`, posts a `utilities`/`cash` ledger entry at `fuelDeliveryCostCents(litres)` (`:185-201`), updates `generatorFuelL`, and restores `gridUp` when remaining hits 0 (`:202-210`).
- `generatorUsable` (`:53-69`) requires autoTransfer, positive kW and fuel; if the automation-asset seam exists it also requires a serviced `generator_auto_transfer` asset (`:63-68`). `powerAvailable` (`:95-103`) additionally requires generator kW ≥ installed automation load.
- `refuel_generator` is registered at `src/farmbench/tools/registry/infrastructure.ts:440-505` with closed schema `{litres}`; it posts `fuel_expense`/`cash` and raises the reserve. Fallback schema exposes `grade`/`litres`/`source`. Low reserve is advertised by `lowGeneratorReserveAlert` (`:459-479`) with `enablingTool: 'refuel_generator'`.
- `buy_automation` with `generator_auto_transfer` installs 20 kW and 200 L (`automation-assets.ts#generator profile:133-139, install path :260-273`), affordable on the opening farm.

## What is broken / missing

- No tool top-up is required in a single 3-day outage: 200 L easily covers 3 nights at ~1-2 L/night, so fuel scarcity is not a real constraint in the shipped horizon. The mechanic is live but low-stakes.
- `advancePowerNight` posts fuel cost only when carrying load; if the generator is unusable, the cost is zero and the farm simply goes dark — there is no penalty beyond skipped automation.
- No daily fuel-burn readout in `buildObservation`; `infrastructure.power.generatorFuelL` is present but burn-per-night and `nightsRemaining` are only in the low-reserve alert.

## How to fix

- Publish `burnLPerNight` and `nightsRemaining` in `infrastructure.power`.
- Add a battery/low-fuel economic penalty (spoilage, critical-load loss) so an unhandled outage has a cash consequence beyond skipped work.
