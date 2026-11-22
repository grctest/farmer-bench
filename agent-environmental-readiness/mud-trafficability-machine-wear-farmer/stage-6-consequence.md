# Stage 6 — Consequence

The agent asks whether blocked or forced work causes actual breakdowns, delays, and costs. Breakdowns, downtime, and hour-based wear/fuel costs are real; the *trafficability-specific* consequences are not — blocked work becomes a delayed or cancelled order, and forced work is impossible. Static wet-soil constants keep the adjacent drown/compaction consequences shut.

## What works

- **Real breakdowns and downtime.** `rollBreakdown` (`src/farmbench/engine/machinery.ts:88-105`) draws on the seeded `machinery` stream; a failure sets `outOfService`, `readyTick`, `partsStatus`, and `workshopJobId` (`machinery-system.ts:133-157`), reduces condition via `applyMachineWear(..., {hours, wearFactor:2})` (`:146`), and pauses the bound work order with reason `machine breakdown` (`:175-203`). `completeReadyRepairs` returns machines to service when `readyTick` elapses (`:366-406`). [[lat.md/machinery-labor#Machinery wear]]
- **Real hour-based costs.** `postWorkOrderCosts` debits `fuel` and `repairs` and credits `cash` for every progressed order (`scheduler/index.ts:930-971`, call at `:1148-1167`). Running more hours genuinely costs more; running zero hours (because work is withheld) posts nothing.
- **Delays and cancellation are real state transitions.** Overdue orders gain bounded priority bumps and auto-cancel with `overdue_window_closed` past `OVERDUE_AUTO_CANCEL_DAYS` (`scheduler/index.ts:1051-1087`); stale paused orders cancel as `stale_paused_order` (`:1035`). The agent sees `OVERDUE_ORDER` notices (`:1062-1087`). [[lat.md/scheduler#Carry-over and resume]]
- **Cold has one live consequence:** the calendar-day +0.05 breakdown nudge for summer diesel in freezing season (`machinery-system.ts:123-130`) can strand a machine and pause work — a real delay, though not tied to soil frost or mud.
- **Tillage/fuel policy consequences are real** for the work that does happen: `tillagePolicyFor(field).fuelMultiplier` scales both fuel and wear postings (`scheduler/index.ts:1150-1159`), and `applyFieldOperationCompletion` refuses `till` on a no-till field ([[lat.md/crops#Tillage strategy and field plans]]).

## What is broken or missing for an AI agent

- **Mud/frost add no direct cost (F-01/F-02).** Since there is no weather term in wear/fuel and no forced-work path, a saturated or frozen field produces no extra repair bill, no extra litres, and no breakdown-risk uplift. The only consequence of unfit soil is that work does not progress; the agent cannot "pay for" timeliness with machine health.
- **Blocked work has no fit-aware recovery (F-09).** `autoResumeDecision` (`scheduler/carry-over.ts`) is published but never called; the queued order simply idles and may auto-cancel. [[lat.md/scheduler#Carry-over and resume]]
- **Static saturation makes wet consequences unreachable (F-08).** `soil.saturation` is fixed at 0.415–0.51 (`soil.ts:89-132`, copied at `:198`, never recomputed in `updateSoilWithFlux:345-430`). The drown-out branch `soil.saturation >= 0.99` (`agronomy.ts:1058`) and wet-roll/compaction conditions (e.g. `crop-operations.ts` roll path keyed on `saturation > 0.85`, `crop-interventions.ts#downForceEstablishmentFactor`) can never fire, even when `waterMm` is at field capacity. So a genuinely soaked field neither drowns a stand nor charges a wet-ground wear debit.
- **Frozen consequence is calendar- and notice-biased (F-07).** `coldStartFailureRisk` (`machinery.ts:641-648`) is dead; `applyFuelColdNotice` (`machinery-system.ts:735-769`) is notice-only; `springFrostRestrictionsActive` affects axle limits (`calibrated-livestock.ts:418-429`), not wear. There is no "worked a frozen field" state change.
- **Breakdown probability is mostly condition/hours.** `breakdownHazard` uses condition and hours (`machinery.ts:65-75`) plus upkeep neglect and the narrow cold nudge (`machinery-system.ts:112-132`); no soil moisture enters. A well-maintained machine on mud is no more likely to fail than the same machine on dust.

## How to fix

- After F-01/F-02: route forced muddy/frozen work through a weather multiplier on wear, fuel, and `breakdownHazard`, persist a per-machine `mudWorkHours` counter, and expose the resulting extra `repairs`/`fuel` debits in the observation so the consequence is auditable.
- Replace static `soil.saturation` thresholds in the drown-out and wet-roll gates with dynamic water-filled pore space (`waterMm / (saturation*1000)`, already computed transiently in `updateSoilWithFlux:387-395`), and add a regression that a soaked field flips those gates. [[lat.md/crops#Soil]]
- Wire `autoResumeDecision` into the Night pass and emit a fit-based alert so blocked work resumes rather than silently cancelling.
- Add a fixed-seed counterfactual: compare NAV, condition, repair spend, and overdue-cancel count between a patient trafficability-aware agent and one that forces work, once the override exists.

## Evidence

Source-verified: `machinery.ts:47-62,65-105,641-648`; `machinery-system.ts:112-170,366-406,735-769`; `scheduler/index.ts:930-971,1035,1051-1087,1148-1181`; `soil.ts:89-132,177-203,345-430`; `agronomy.ts:1058`; `calibrated-livestock.ts:418-429`; public barrels for `autoResumeDecision`. No runtime probe (EIO/no `bun`), see folder README.
