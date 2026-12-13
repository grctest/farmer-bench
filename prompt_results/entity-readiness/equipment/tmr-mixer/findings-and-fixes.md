# Findings and fixes - `tmr_mixer`

No source, tests, catalogs, configuration or `lat.md/` were modified.

## TMR-F01 - High - Wagon fuel cannot be refuelled; the mix loop dead-ends

- **Where**: `src/farmbench/tools/registry/inputs.ts` (`TMR_DEFAULT_TANK_CAPACITY_L = 100`, `mix_tmr`: `tankBeforeL = selected.fuelTankL ?? TMR_DEFAULT_TANK_CAPACITY_L`, persists `fuelTankL`, never stamps `fuelCapacityL`); `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (`POWER_UNIT_REQUIRED` when `machine.fuelCapacityL === undefined && catalogEntry.fuel_capacity_l === null`); catalog `tmr_mixer.fuel_capacity_l: null`.
- **What**: mixing burns diesel from a hardcoded 100 L tank, but the only refuel tool refuses the wagon as an implement without an onboard tank and points at its tractor - which `mix_tmr` never draws from. After the fallback tank reaches the 5 L reserve the loop is blocked with an enabling tool that cannot act.
- **Why it matters**: the advertised recovery is dead and the core ration loop is finite and unrecoverable; this is the prompt's remaining "tmr-tank" caveat plus its consequence.
- **Fix**: publish a real `fuel_capacity_l` for `tmr_mixer` (or draw fuel from the bound tractor), stamp `fuelCapacityL` when mixing, and let `refuel` fill it. Regression: positive - mix, drain, `refuel`, mix again succeeds; negative - a tractor-drawn implement with a null tank still gets `POWER_UNIT_REQUIRED` and never burns fuel.

## TMR-F02 - Low - TMR top-dress has no health/SCC effect

- **Where**: `src/farmbench/engine/livestock-tick-helpers.ts` (1.1 milk multiplier while `fedTMRUntilDay` covers the day).
- **What**: the TMR top-dress is a flat +10% milk; skipping it is an opportunity cost, not a health penalty. Ration incompleteness is the separate real multiplier (`livestock-ration.ts#evaluateRation`).
- **Fix**: if the design intends a health/SCC penalty, wire it; otherwise document the top-dress as a yield bonus only.
- **Regression**: positive - a herd fed TMR shows the documented health delta; negative - no TMR yields exactly the base milk with no SCC change.

## TMR-F03 - Low - Cold-season wear multiplier is 4, not 2

- **Where**: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- **Fix**: align the prompt/lat wording or the constant.
- **Regression**: positive - freezing wear is 8x warm; negative - warm stays 0.5.

## TMR-F04 - Low - No hard six-exposure annual cap

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
- **Fix**: gate on `coldExposureCount < 6` per year or document attenuation as intended.
- **Regression**: positive - seventh exposure charges zero; negative - first charges full.

## TMR-F05 - Low - `applyMachineLayUp` request branch unreachable

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`automatic = true`).
- **Fix**: make `automatic` a real predicate or delete the dead branch/notice.
- **Regression**: positive - with automatic lay-up off, requested units lay up and others notice; negative - default unchanged.
