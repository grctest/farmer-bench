# Stage 3 — Cold-start risk

Question: does summer diesel in freezing weather create real failure risk?

## Design intent

`lat.md/machinery-labor.md#Machinery wear`: `coldStartFailureRisk` and `machineGrounded` gate availability. The prior audit called the helper dead code with a flat 5% add-on.

## What works

- `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (`:978-985`) returns 0 when not freezing, 0 when winter diesel, and **0.25** for summer diesel on a freeze day. The old `COLD_START_UPSET_PCT = 0.05` module-local const no longer exists in current source (grep confirms), so the documented helper is the single source of truth.
- It is called on the live path at `src/farmbench/engine/machinery-system.ts:181-184` (guarded by `machine.fuelTankL !== undefined && > 0`) and at `tools/registry/machinery.ts:279-281` for observation.
- Starting machines enter the fuel regime: `src/farmbench/engine/scenario.ts:344-373` sets `fuelTankL`/`fuelCapacityL` from the equipment catalog whenever capacity is published (utility tractor 70 L, row-crop tractor 250 L, combine 500 L, grain truck 300 L), with `fuelGrade: 'summer'`. So the path is live on day 1 without an agent refuel.
- The risk is persisted on the machine as `coldStartRiskPct` (`machinery-system.ts:232,250`) and surfaced in observation and the ≥25% alert.

## What is broken / missing

- Risk is computed only inside the branch that requires an **active work order with `lastProgressHours > 0`** (`machinery-system.ts:160-184`); a parked machine on a freezing day has no cold-start risk in the tick, even though overnight cold-soak (stage 5) still damages it.
- Machines whose catalog capacity is null (planter, sprayer_pull, headers, chisel plow, cultivator) never enter the fuel regime and are outside the cold-start model entirely.

## How to fix

- Evaluate and persist `coldStartRiskPct` for every machine with a tank each freezing night, independent of field work.
- Give non-tanked implements a default capacity (e.g. `defaultFuelCapacityL`) or document them as cold-start-exempt in `get_machinery_status`.
