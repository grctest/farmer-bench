# Stage 4 — Breakdown hazard

Question: does cold-start risk convert into actual breakdowns?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` says `breakdownHazard` and `rollBreakdown` model failures and `createMachinerySystem` runs the Night fleet pass.

## What works (source-verified)

- `src/farmbench/engine/machinery.ts#breakdownHazard` (`:266-276`) returns `min(0.25, 0.01 + 0.15 * conditionFactor * hoursFactor)` with hours capped at 10; `#rollBreakdown` (`:340-357`) draws on the seeded `machinery` stream keyed by year/day/phase/machine id.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`:217+`) computes `probability = breakdownHazard(machine, hours) * ppeHazardFactor(next)` (`:367-368`), adds the neglect uplift (`:369-378`), adds `coldRisk` (`:379`), caps at **0.6** (`:380`) and rolls it (`:383-392`). A hit sets `outOfService: true`, `readyTick` 2–5 days out, `partsStatus`, `workshopJobId` and stamps `coldStartRiskPct` (`:394-407`).
- `src/farmbench/engine/machinery.ts#repairMachine` (`:360-369`) and `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` provide the repair path; grounding is published as `grounded`/`available` in observation (`observe.ts:1942-1954`).
- `applyMachineColdExposure` (`:1647-1719`) is a separate nightly condition/resale loss path, shared with lay-up; both are real mutations.

## What is broken / missing for an AI agent

- The cold uplift applies only when `machine.fuelTankL > 0` (`machinery-system.ts:317-320`); machines that never entered the fuel regime have `coldRisk = 0` in the breakdown roll even on a freezing day, so a sprayed implement relies on exposure loss alone.
- `breakdownHazard`'s standalone cap (0.25) and the system cap (0.6) are different layers documented only in a comment (`machinery.ts:261-265`); an agent computing expected failures from the tool-visible `coldStartRiskPct` will understate the combined probability.
- `COLD_START_UPSET_PCT` (stage 3) is absent as an exported constant, so no caller can reference the published magnitude directly.

## How to fix

- Apply the cold risk to `winterExposureEligible` machines as well as fueled machines.
- Publish the combined capped probability in status and export the named upset constant.
