# Stage 5 — Wear and fuel

The agent expects muddy or frozen work to add real wear and fuel burn. Wear and fuel *are* real state mutations and ledger postings — but their magnitude is a function of operating hours and calibration/weight only. **There is no weather, mud, soil-moisture, or frozen-ground term anywhere in either formula.**

## What works

- `applyMachineWear` (`src/farmbench/engine/machinery.ts:47-62`) genuinely mutates `condition`, `engineHours`, and `resaleValueCents` (wear points `min(5, hours * wearFactor * 0.1)`; `:52-60`). [[lat.md/machinery-labor#Machinery wear]]
- `machineFuelBurnL` (`machinery.ts:621-639`) computes `hours * rateLPerHour * (1 + calibrationUplift)` and is called in `createMachinerySystem` (`machinery-system.ts:106-110`) to decrement `machine.fuelTankL` (`:154-156`, `:160-170`). `defaultFuelCapacityL` sizes tanks (`:603-618`). [[lat.md/machinery-labor#Fuel and logistics]]
- Ledger settlement is real: `postWorkOrderCosts` (`scheduler/index.ts:930-971`) debits `fuel` for `fuelLitresValue * 100` cents times the diesel supply-shock multiplier (`:938-946`) and debits `repairs` for `wearHoursValue * 100` cents (`:947-960`), crediting `cash` (`:961-965`). The scheduler calls it for every progressed order with `fuelLitresValue = hours * 12 * tillageFactor` and `wear = hours * tillageFactor` (`:1148-1167`). Additional machine-condition wear is applied on completion (`scheduler/index.ts:1178-1181`).
- Breakdowns are real: `breakdownHazard` (`machinery.ts:65-75`), seeded `rollBreakdown` on the `machinery` RNG stream (`:88-105`), out-of-service/downtime/parts state in `machinery-system.ts:133-157`, and order pausing on `machine breakdown` (`:175-203`). [[lat.md/machinery-labor#Machinery wear]]
- A *calendar* freezing effect exists: `isFreezingSeason(day)` (`machinery.ts:598-600`, days ≤45 or ≥330) plus summer diesel adds `COLD_START_UPSET_PCT = 0.05` to breakdown probability in the fuel regime (`machinery-system.ts:66-67`, `:123-130`), and `applyFuelColdNotice` posts a `FUEL_GELLING_RISK` notice (`:735-769`). This is the only place cold touches machinery.

## What is broken or missing for an AI agent

- **No weather-driven wear term (F-01, critical).** `MachineWearInput` is exactly `{ hours, wearFactor }` (`machinery.ts:16-19`). All four production callers pass constants: `wearFactor: 2` on breakdown (`machinery-system.ts:146`), `0.5` on normal operation (`:159`) and on work-order completion (`scheduler/index.ts:1178-1181`). `applyMachineWear` never receives soil moisture, temperature, rain, or trafficability. Working a field at 99% of field capacity wears the machine identically to working it at 50%.
- **No weather-driven fuel term (F-01, critical).** `machineFuelBurnL` has only `calibrationUplift`; `regimeFuelUplift` (`machinery-system.ts:338-363`) is the sum of calibration-overdue debits (planter/sprayer/combine/tyres) and configured machine weight (`machineWeightFuelUpliftPct`, `machinery.ts:533-550`). The scheduler's fuel basis is a flat 12 L per field-hour (`scheduler/index.ts:1158`). Mud drag, soil adhesion, and frozen-ground rolling resistance are absent.
- **`coldStartFailureRisk` is dead.** `machinery.ts:641-648` implements winter-diesel cold-start risk but has **no production caller** (only its definition and public-barrel exports). The live cold path is the calendar-day breakdown nudge above, keyed on the calendar and fuel grade, not on frozen *soil* or work being attempted.
- **Cold effect is narrow and partly notice-only.** The +0.05 breakdown nudge applies only when `inRegime` (fuel tank or calibration seam present), `fuelTankL > 0`, `winterDiesel !== true`, and `isFreezingSeason(day)` (`machinery-system.ts:113-131`); `applyFuelColdNotice` only emits a notice (`:735-769`). No wear or fuel burn changes on a frozen day.
- **`springFrostRestrictionsActive` is about axle limits, not wear.** The re-export at `machinery.ts:8` is consumed by `calibrated-livestock.ts:418-429` for spring frost axle limits; it does not modify machine condition or fuel.
- **No per-field work-condition record.** Nothing stores "hours worked on saturated/frozen soil" on a machine or field, so even if a future wear term existed, the agent could not audit it from `get_machinery_status`. [[lat.md/machinery-labor#Fuel and logistics]]

## How to fix

- Extend `MachineWearInput` with an optional weather/soil context (`soilWaterFraction`, `frozen`, `weatherWearMult`) and compute the multiplier inside `applyMachineWear` from a published, calibrated band (e.g. 1.0 trafficable → up to 2.5 on saturated/frozen ground). Change all three callers to pass the field's soil state at the time of work, including the proposed `trafficOverride` path from F-02.
- Extend `machineFuelBurnL` with a `terrainOrWeatherUplift` argument and fold it into `regimeFuelUplift` (`machinery-system.ts:338-363`) and the scheduler's `fuelLitresValue` (`scheduler/index.ts:1158`) from the same field-soil context. Keep the `weather`/`soil` RNG stream address for any stochastic mud drag. [[lat.md/simulation#Determinism]]
- Wire `coldStartFailureRisk` into the freezing-season breakdown path (or delete it so there is one live cold mechanic), and persist `mudWorkHours`/`weatherWearDelta` on the machine seam for `get_machinery_status`.
- Add a fixed-seed counterfactual test: same plan, same hours, one arm on trafficable soil and one forced onto saturated soil; assert strictly more condition loss and fuel burn in the mud arm.

## Evidence

Source-verified: `machinery.ts:16-19,47-62,65-75,88-105,533-550,598-600,621-648`; `machinery-system.ts:66-67,98-170,338-363,735-769`; `scheduler/index.ts:930-971,1148-1181`; `calibrated-livestock.ts:418-429`. No runtime probe (EIO/no `bun`), see folder README.
