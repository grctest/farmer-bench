# Stage 5 — Cold exposure

Machines left out through the freeze should realistically degrade and break down; stored machines should not. The engine models neither. Wear is work-driven only, the one cold term is a 5% additive breakdown hazard while a machine is actively working on a freezing day, and idle winter exposure is free. [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]] [[lat.md/weather#Daily weather]]

## What works

- Active work does wear machines and can break them: `createMachinerySystem` finds an operating order with `lastProgressTick === clock.ticks` (`src/farmbench/engine/machinery-system.ts:86-92`), adds `breakdownHazard` (`:112`), applies `applyMachineWear` with `wearFactor: 0.5` normally (`:159`) and `2` on a breakdown (`:146`), and rolls a seeded `rollBreakdown` (`:133-142`). A triggered breakdown sets `outOfService`, `readyTick`, and parts/workshop fields (`:145-157`) and pauses the work order (`:175-203`); `completeReadyRepairs` returns the machine to service later (`:366-406`).
- There is a live cold-related additive: `COLD_START_UPSET_PCT = 0.05` (`:67`) is added when the machine has fuel, `winterDiesel !== true`, and `isFreezingSeason(clock.day)` (`:124-130`), then capped at 0.6 (`:131`). `applyFuelColdNotice` emits `FUEL_GELLING_RISK` for summer-grade fuel on a freezing day (`:735-769`).
- Fuel grade is agent-reachable and consequential: `refuel(grade:'winter')` stamps `winterDiesel` (`src/farmbench/tools/registry/machinery-logistics.ts:198-205,269,340`), clearing both the additive and the notice. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No idle cold exposure (F-02/F-06).** The loop at `machinery-system.ts:85-173` returns the machine unchanged when `hours <= 0` or `outOfService` (`:93`). A machine parked outside all winter accrues no condition loss, no freeze damage, and no failure. `applyMachineOdometer` (`:790-805`) and `applyMachineLayUp` (`:807-865`) are the only Night machine mutations, and neither reads weather or condition for exposure.
- **The documented 25% cold-start helper is dead.** `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:642-648`) has no production caller; its only references are its definition and `tests/unit/engine/machinery-09-gaps.test.ts:19,376-378`. The live effect is a flat 5% add-on, not the published model.
- **The hazard is work-gated and therefore rarely fires.** The +5% requires an `active` work order that progressed on that exact tick (`:86-92,112-130`); freezing soil blocks field work through trafficability, so the very conditions that should cause cold failures suppress the only cold term. See [[agent-environmental-readiness/cold-start-machinery-farmer]].
- **No season or temperature input to wear.** `applyMachineWear` (`machinery.ts:47-62`, cited in [[lat.md/machinery-labor#Machinery wear]]) takes hours and a wear factor only; no cold-soak, freeze-thaw, or storage term exists, so "fogging" cannot change a machine's trajectory.
- **Freeze window omits mid-winter.** `isFreezingSeason` (`machinery.ts:598-600`) maps roughly to March 1 – April 14 and late January – February under the pinned calendar (`src/farmbench/core/calendar.ts:11-12`), leaving December and most of January uncovered. Cold exposure on those days is impossible by construction.
- **Starting machines are fuel-less.** Without a `fuelTankL` seam, a fresh farm's machines never enter the regime that carries the cold term (`:94-100`), so the cold path is dormant until the agent refuels.

## How to fix

- Add an explicit Night cold-exposure pass: for each machine, compute a bounded condition debit from a state-derived freeze intensity (`weatherForRunDay` temperature, or the freeze calendar once calibrated), multiply by a protection factor from `laidUp` and `winterDiesel`, post a `MACHINE_COLD_DAMAGE` notice, and persist the loss.
- Fire a seeded spring-start check on the first non-freezing work order of the year, using `coldStartFailureRisk` rather than an orphaned helper; make the stored/unstored delta observable in `get_machinery_status`.
- Align the freeze window with the actual weather and calendar, and make `applyMachineWear` accept an optional season/temperature term so stored machines can be demonstrably preserved.
- Add a fixed-seed regression comparing a laid-up fleet's terminal condition/NAV to an unlaid-up fleet.

## Evidence

Source-verified: `src/farmbench/engine/machinery-system.ts:67,85-173,175-203,366-406,735-769,790-805,807-865`; `src/farmbench/engine/machinery.ts:47-62,598-600,642-648`; `src/farmbench/tools/registry/machinery-logistics.ts:198-205,269,340`; `src/farmbench/core/calendar.ts:11-12`; `tests/unit/engine/machinery-09-gaps.test.ts:19,373-378`; sibling audit [[agent-environmental-readiness/cold-start-machinery-farmer]]. Runtime probe unavailable (environment EIO / no `bun`), see folder README.
