# Stage 4 — Breakdown hazard

Question: does cold-start risk convert into actual breakdowns?

## Design intent

`lat.md/machinery-labor.md#Machinery wear`: `breakdownHazard`, `rollBreakdown` and `repairMachine` model failures; `lat.md/tool-domains.md#Work-order tools` describes paused work orders and recovery alerts.

## What works

- `src/farmbench/engine/machinery-system.ts:203-216` starts from `breakdownHazard(machine, hours)`, adds neglect uplift and then `probability += coldRisk` (`:214`), capped at 0.6. `rollBreakdown` (`:219-227`) uses the same seeded stream, so a +0.25 cold risk materially raises failure odds.
- A triggered breakdown sets `outOfService: true`, `readyTick`, `partsStatus`, `workshopJobId`, applies 2x wear and records `coldStartRiskPct` (`:230-246`).
- Active/reserved work orders bound to the broken machine are paused with reason `machine breakdown` (`:261-274`), and `buildObservation` surfaces a paused order alert naming `repair_machine` and `activate_work_order`.
- `repair_machine`/`complete_repair_job` return the machine to service with real downtime/parts costs (`machinery.ts#repairMachine`, `shop.ts#completeRepairJob`).

## What is broken / missing

- The hazard is gated on `operatingOrder.lastProgressHours > 0` and `!machine.outOfService` (`machinery-system.ts:160-166`). Frozen soil blocks most field work (`lat.md/weather.md#Work windows`, `soil.ts#isTrafficable` frozen gate), so the very weather that creates cold-start risk usually prevents the work needed for the risk to bite. Only `trafficOverride` work orders (`:167-172`) reliably exercise it.
- With no work order, the 0.25 risk is visible in observation but never rolls; the dominant realized consequence becomes overnight cold-soak (stage 5), not a cold-start breakdown.

## How to fix

- Roll a small cold-start failure even for an idling machine with a tank on a freezing night, while keeping the work-time hazard for load-induced failures.
- Publish a traffic-override advisory so an agent can deliberately start a machine in the cold when testing the path.
