# Phase clock, tick order, Night settlement, upkeep

Docs: `lat.md/simulation.md#Phase clock`, `#Tick ordering`; `lat.md/finance-night.md`; `lat.md/finance.md#Night settlement`; `lat.md/machinery-labor.md#Inputs and upkeep`.
Source: `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`, `engine/clock.ts`, `engine/tick.ts#runTick`, `engine/facade.ts#endPhase`, `engine/finance-system.ts#createFinanceSystem`, `engine/upkeep.ts`.

## Observed (source-verified)

### Phase clock and tick order

- `runDispatcherNoopYears(seed, years)` validates a positive safe-integer year count and computes `requestedSteps = years * 1460` (dispatcher-scripted.ts:35-48), so a no-op year is exactly 365 days x 4 phases.
- The CLI defaults `--driver` to `noop_loop` (commands/run.ts:199-202) and routes years >= 2 through `runDispatcherNoopYears` (320).
- `runTick` advances the clock first, validates that the system set and order are canonical (`assertSameSystemSet`, `validateSystemOrder`), runs every system, then checks invariants (tick.ts:83-116). `endPhase` (facade.ts:297) validates the exact system names and runs full invariants on Night close (or `FARMBENCH_VALIDATE=always`), so every no-op Night is validated.
- `endPhase` returns the run unchanged when the farm is bankrupt (`isBankrupt`), freezing the clock rather than ticking a terminal run.

### Night settlement

- The finance composer (finance-system.ts:130) runs one fixed order of >20 passes; each wrapper is a no-op unless its state seam exists, and settlement is once-keyed (`lat.md/finance.md#Final finance parity pass`). Insurance billing stamps `premiumBilledYearIndex`, payroll posts once, property tax is year-stamped, upkeep accrual is incremental, and interest accrues in the lending tail.
- On a do-nothing farm the lease rent, insurance premium, property tax, upkeep debt and interest still post - exactly what a control run should demonstrate.

### Upkeep debt

`applyUpkeepDeferredAccrual` posts a Night observer charge of `round(totalDebtPoints * 100 / 7)` cents, with `assetDebtHaircutPct` reducing neglected asset value (up to 30%). Items inside their due window accrue nothing (`dueWindowOpen` gate), so a no-op run accrues debt from the items already deferred at opening, not from inactivity alone.

## Verdict

**Guarded**: phases commit, Night validates, and settlement is once-keyed. (One multi-year caveat: the deferral age uses day-of-year only - see the multi-year prompt findings.)
