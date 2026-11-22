# Stage 5 — Wear

The persona explicitly "accounts for doubled wear on machines worked in the cold." Source verification finds **no cold-season wear multiplier anywhere**: `applyMachineWear` has no season or temperature input, and every caller uses a fixed factor. The only doubled wear is on a *breakdown* event, which is a different mechanic. This is the most direct contradiction between prompt intent and shipped code.

## What works

- `applyMachineWear(machine, { hours, wearFactor })` (`src/farmbench/engine/machinery.ts:46-62`) makes a real state mutation: condition drops by `min(5, hours·wearFactor·0.1)`, engine hours accrue, and resale value is recomputed from the stable `fullConditionValueCents` basis (`machinery.ts:124-147`). [[lat.md/machinery-labor#Machinery wear]]
- Wear is applied in two independent paths: the scheduler credits `wearFactor: 0.5` when a work order completes (`src/farmbench/engine/scheduler/index.ts:1178-1181`), and the machinery tick applies `0.5` on a normal working tick or `2` when a breakdown occurs (`src/farmbench/engine/machinery-system.ts:146, 159`). Contractor work also charges wear at `0.5` (`src/farmbench/tools/registry/machinery.ts:1260-1268`).
- The scheduler also posts real fuel/wear ledger costs for machine work (`[[lat.md/scheduler#Scheduling loop]]`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`). [[lat.md/machinery-labor#Fuel and logistics]]
- Machine condition feeds `machineGrounded` (< 40, `machinery.ts:163-164, 232-235`), `machineWorkRateFactor` (`:77-85`), `breakdownHazard` (`:64-75`), and auction value (`:775-799`), so wear itself is consequential — it is just not cold-sensitive.

## What is broken or missing for an AI agent

- **No doubled cold-season wear.** `applyMachineWear` (`:47-62`) accepts only `hours` and `wearFactor`; there is no `day`, `temperatureC`, `season`, or `isFreezingSeason` parameter. Every caller passes a constant: `0.5` normal (`machinery-system.ts:159`; `scheduler/index.ts:1180`; `tools/registry/machinery.ts:1264`) and `2` on breakdown (`machinery-system.ts:146`). The "2" is a breakdown penalty, not a cold multiplier. [[lat.md/engine-support#Effects and commands]]
- **`wearHours` is dead code.** `src/farmbench/engine/physics.ts#wearHours:188-204` accepts a `wearFactor` and multiplies `plan.timeHours` by it, but has **no production caller**; no path passes a cold factor. A plausible hook for doubling cold wear exists and is unused. [[lat.md/engine-support#Memory and physics]]
- **No observability of wear rate.** `get_machinery_status` reports `condition` and `engineHours` (`tools/registry/machinery.ts:193-194`) but no `wearRatePct` or cold multiplier, so an agent cannot even detect that cold wear is flat. [[lat.md/tools#Observations]]
- **No calibration or source citation for the 0.5/2 factors** in the provisional register; they are hard-coded rates. [[lat.md/catalog-domains#Registers and realism data]]

## How to fix

- Add a season input to the working-tick wear call: in `createMachinerySystem` (`machinery-system.ts:159`), compute `const wearFactor = isFreezingSeason(clock.day, tempC) ? 1.0 : 0.5;` (or a calibrated `COLD_WEAR_MULTIPLIER`), keeping the breakdown factor `2` separate. Mirror it in the scheduler path (`scheduler/index.ts:1178-1181`) so completion-time wear is consistent.
- Either call `wearHours` from the scheduler with that factor or delete it as dead code.
- Add `wearFactorApplied` / `coldWearActive` to `get_machinery_status` and to the work-order settlement data so an agent can verify the doubling in a tool result.
- Add a seed-1 regression comparing condition after equal work hours on day 60 vs day 360.

## Evidence

Source-verified: `engine/machinery.ts:46-62, 124-147, 163-164, 232-235`; `engine/machinery-system.ts:146, 159`; `engine/scheduler/index.ts:1178-1181`; `engine/physics.ts:188-204`; `tools/registry/machinery.ts:1260-1268`; `tools/registry/machinery.ts:185-216`. Runtime probe unavailable (environment EIO), see folder README.
