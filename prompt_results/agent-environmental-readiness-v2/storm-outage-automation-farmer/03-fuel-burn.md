# Stage 3 - Fuel burn

Question: does the generator burn fuel nightly and actually keep power on?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Power availability is a real gate.** `powerAvailable` (`src/farmbench/engine/power-system.ts:236-245`) is true with grid up, or with a usable generator whose effective kW (`generatorKw * generatorInfrastructureFactor`) covers `installedAutomationLoadKw`.
- **A generator is a real asset.** `generatorUsable` (`:136-157`) requires `autoTransfer`, positive kW and fuel, an unfailed infrastructure generator (`generatorInfrastructureFactor`, `:124-134`), and a serviced `generator_auto_transfer` automation asset when one is registered.
- **Fuel burns and is priced on outage nights.** `advancePowerNight` (`:363-446`) decrements `outageDaysRemaining` once per Night, burns `generatorNightFuelLitres`, posts `utilities` debit / `cash` credit through `fuelDeliveryCostCents`, reduces the reserve, and restores `gridUp` when the count reaches zero. It runs after rule evaluation so every reported night is seen as down by consumers (`src/farmbench/engine/automation.ts:806`).
- **Exhaustion is visible.** Emptying the reserve while the outage continues emits `OUTAGE_FUEL_EXHAUSTED` with `enablingTool: 'refuel_generator'` (`power-system.ts:412-440`), and the low-reserve alert covers the positive-but-insufficient case (`:816-839`).
- **The load test is exact.** `installedAutomationLoadKw` sums the rated draw of serviced automation assets (`:159-175`), and the same helper feeds the reserve-hours projection (`:177-186`) and the availability factor (`:196-217`).
- A committed test pins the intent: `tests/unit/engine/enh-power-continuity.test.ts:127` ("an outage pauses exactly the power-gated automation"), not run here.

## What is broken or missing

1. **Burn ignores the load carried.** `generatorBurnForNight(generatorKw)` is `max(1, kW * 0.05)` (`power-system.ts:334-342`) regardless of `installedAutomationLoadKw`. The one-litre floor masks the difference for the shipped 20 kW registration (20 x 0.05 = 1 L), so the load term only shows above 20 kW - but a unit carrying nothing still burns 1 L, and the load-sizing in `powerAvailable` and the fuel sizing in `advancePowerNight` disagree (SOA-03).
2. **It burns even when it cannot carry the load.** `carrying = !power.gridUp && generatorUsable(state)` (`:377-378`), so a generator too small for the installed load still burns fuel every night while automation stays paused.
3. **It ignores the infrastructure derate in burn.** Capacity uses `generatorKw * generatorInfrastructureFactor`, but burn uses raw `generatorKw` (`:334-342`, `:377-390`).
4. **No refuel quote is attached to the exhaustion notice.** The notice names the tool but not the litres or cost needed; `refuel_generator` is a separate call.

## Fixes

- Size the burn from the carried load: `max(1, min(generatorKw, max(loadKw, 1)) * GENERATOR_BURN_L_PER_KW_NIGHT)`, and skip the burn when `installedAutomationLoadKw === 0`.
- Use the effective (derated) capacity for both the load test and the burn.
- Include the required litres and cost in the exhaustion/low-reserve data (`generatorReserveHoursForState` already knows the load).
