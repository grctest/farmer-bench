# Stage 6 — Consequence

**Question:** do blocked or forced work cause actual breakdowns, delays and costs?

## What works

- Breakdowns are real: `breakdownHazard`/`rollBreakdown` are applied on the live machinery tick (`src/farmbench/engine/machinery-system.ts:203-227`) with cold-start risk from `coldStartFailureRisk` now actually called (`:181-184` — previously dead helper). A breakdown sets `outOfService`, `readyTick`, parts status and pauses the active work order with reason `machine breakdown` (`:228-274`).
- `applyMachineWear` mutates `condition`, `engineHours` and recomputed resale (`machinery.ts:183-197`); `postWorkOrderCosts` debits `fuel`/`repairs` and credits `cash` (`scheduler/index.ts:1175-1194`), so forced work lands in the ledger and affects NAV through the machinery bucket.
- Recovery alerts exist for machine-breakdown and weather pauses (`lat.md/tools#Observations`; `src/farmbench/engine/observe-alerts.ts` via `MACHINE_BREAKDOWN` → `repair_machine`, `observe-alerts.ts:1411`).
- `mudWorkHours` persists across ticks and produces an observation alert (`machinery.ts:189-195`; `observe-alerts.ts:901-906`).

## What is broken / missing for an agent

- The breakdown probability is not actually raised by mud/frozen conditions. `weatherWearMultiplier` changes condition loss but `rollBreakdown` receives `breakdownHazard(machine, hours)` plus calibration/neglect/cold terms (`machinery-system.ts:203-215`); there is no mud-driven hazard uplift. So "pushing through mud wears machines down" is true for condition and fuel, but a mud-specific breakdown is not modelled.
- Delays from blocked work are soft: unfit orders are skipped, then held/auto-cancelled rather than rescheduled against a trafficability resume condition (stage 4). The agent sees a lost opportunity, not a priced delay.
- No pre-work trafficability alert (stage 1), so the consequence is only perceivable after the fact through `mudWorkHours`.

## How to fix

Add a bounded mud/frozen term to the breakdown probability in `createMachinerySystem.run` derived from `weather.trafficabilityReason` (e.g. +0.05 on forced muddy work), and attach fit-based resume conditions at the skip sites in `runScheduler`. Add a seeded assertion that forced work on a wet field produces strictly greater condition loss, fuel debit and a mud-work notice than the same order on a dry field.

**Docs:** `lat.md/machinery-labor.md#Machinery wear`, `#Acquisition and auctions`; `lat.md/scheduler.md#Carry-over and resume`.
