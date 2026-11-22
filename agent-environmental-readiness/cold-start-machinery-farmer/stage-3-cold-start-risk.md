# Stage 3 — Cold-start risk

This is where the persona's edge should bite: summer diesel in freezing weather should create a real failure risk. The engine **does** add a real breakdown probability, but the documented helper `coldStartFailureRisk` (25%) is dead code, the operative effect is a flat 5% add-on, and the whole path is dormant until the agent has refuelled. So the mechanic is live but weaker, differently calibrated, and invisible compared with the design.

## What works

- `coldStartFailureRisk(winterDiesel, freezing)` exists at `src/farmbench/engine/machinery.ts:641-648` and returns `0` when not freezing, `0` for winter diesel, `0.25` for summer diesel in freezing weather. [[lat.md/machinery-labor#Machinery wear]]
- The operative hazard is `COLD_START_UPSET_PCT = 0.05` (`src/farmbench/engine/machinery-system.ts:67`) added at `:123-130` when: the machine is `inRegime` (`fuelTankL !== undefined || calibrationDays !== undefined`), `fuelTankL !== undefined`, `fuelTankL > 0`, `winterDiesel !== true`, and `isFreezingSeason(clock.day)`. The resulting probability is capped at 0.6 (`:131`) and rolled by `rollBreakdown` on the `machinery` RNG stream (`:133-142`; `machinery.ts#rollBreakdown:88-105`). This is real state-affecting risk, not a notice. [[lat.md/simulation#Determinism]]
- The matching notice `FUEL_GELLING_RISK` is emitted for the same condition (`:735-768`) and reaches observation notices (`observe.ts:1006-1020`). [[lat.md/tools#Observations]]
- The generator fallback schema exposes `grade`, `litres`, `machineId`, `source` for `refuel` and `machineId` for `get_machinery_status`, so the mitigation input is provider-reachable. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **`coldStartFailureRisk` has no production caller.** It is referenced only by its own definition and by documentation/tests; `machinery-system.ts` imports `isFreezingSeason` (`:23`) but not `coldStartFailureRisk`. `[[lat.md/machinery-labor#Machinery wear]]` says the helper "gates availability" — it does not. Existing audit `agent-readiness-v3/maintenance-shop-farmer/findings-and-fixes.md` MSH-09 recorded this and it remains open. Two competing cold-start numbers (0.25 vs 0.05) exist; the live one is five times smaller.
- **The hazard is dormant on a fresh farm.** `createMachinerySystem` only adds the upset if `machine.fuelTankL !== undefined` (`:124`), and starting machines have no `fuelTankL` (`src/farmbench/engine/scenario.ts:312-325`). Until an agent calls `refuel` for a reason unrelated to cold, summer diesel in "summer fuel" is not even modelled — there is no tank to gel. Nothing in orientation tells the agent to refuel to *enable* the risk it must then mitigate.
- **The hazard only fires on a working tick.** The machine loop looks for an `active` work order with `lastProgressTick === clock.ticks` and `lastProgressHours > 0` (`:86-92`); idle machines get no risk. Winter field work is itself constrained by `isTrafficable` returning false when soil temperature < 2 °C (`src/farmbench/engine/soil.ts:448-456`), so the practical exposure window is narrow and self-inflicted. An agent that simply does no winter field work faces zero cold-start risk at zero cost. [[lat.md/crops#Soil]]
- **Uncalibrated magnitude.** `COLD_START_UPSET_PCT = 0.05` is a provisional constant with no catalog entry or source register citation; it is additive on top of `breakdownHazard` (base `0.01 + 0.15·conditionFactor·hoursFactor`, capped 0.25, `machinery.ts:64-75`) and does not scale with how cold the day is. [[lat.md/catalog-domains#Registers and realism data]]
- **Only a notice surfaces it.** No `coldStartRiskPct` is returned by `get_machinery_status` (`tools/registry/machinery.ts:185-216`) and no alert exists in `buildObservation` (`observe.ts:885-970`).

## How to fix

- Make one source of truth: call `coldStartFailureRisk(machine.winterDiesel !== true, isFreezingSeason(clock.day, tempC))` from `createMachinerySystem` in place of the hard-coded `+ COLD_START_UPSET_PCT`, or delete the helper and correct `[[lat.md/machinery-labor#Machinery wear]]`. Calibrate the value explicitly in the source register.
- Give every starting machine a defined `fuelTankL`/`fuelCapacityL` and a `fuelGrade` (e.g. 'summer'), so the risk exists from day 1 and the persona can act without discovering a hidden precondition.
- Add `coldStartRiskPct` to `get_machinery_status` and a `coldStartAlerts()` source to `buildObservation` with `enablingTool: 'refuel'`.
- Gate the risk on actual daily temperature, not just the calendar band (see stage 2).

## Evidence

Source-verified: `engine/machinery.ts:47-75, 88-105, 598-600, 641-648`; `engine/machinery-system.ts:23, 67, 71-142, 735-768`; `engine/scenario.ts:312-325`; `engine/soil.ts:448-456`; `tools/registry/machinery.ts:185-216`; `tools/input-schema-fallbacks.json:tools.refuel`. Runtime probe unavailable (environment EIO), see folder README.
