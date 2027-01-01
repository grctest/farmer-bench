# Stage 5 — Breakdown avoidance

Persona question: does condition and engine hours actually drive breakdown odds,
grounding, cold-start risk and paused-order recovery — and do the shop tools reduce
that risk?

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** Shop jobs now persist and resume their paused
work orders through the same gate as direct repairs (MSH-32), and the generic
ready-tick pass no longer clears an open shop job's downtime.

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Functional (engine), with a recovery mismatch on the shop path.**
Every named helper has a live caller in `createMachinerySystem` or the scheduler.
The defect is that the shop repair path does not ride the persisted pause/resume
seam (MSH-32), so the "repair → resume" recovery is manual for shop jobs.

## Trace

| Element | Exact source | Evidence |
|---|---|---|
| Tick caller | `engine/machinery-system.ts#createMachinerySystem` (per-phase) | source-verified |
| Wear | `applyMachineWear` — live at `machinery-system.ts:549` (breakdown branch) and `:570` (normal). Inputs: `hours`, `wearFactor` (freezing `COLD_WEAR_MULTIPLIER` vs 0.5, fuel-quality, implement fouling), weather, loader load; condition loss `min(5, baseWear…)`, resale recomputed via `withRecomputedResale`. | source-verified |
| Hazard | `breakdownHazard(machine, hours)` = `min(0.25, 0.01 + 0.15*(100-condition)/100 * min(1,hours/10))`, live at `machinery-system.ts:434`; headers use `headerBreakageHazard`; PPE discounts via `ppeHazardFactor`. | source-verified |
| Uplifts | `machineBreakdownProbability` adds `machineryNeglectUpliftWithLedger(machine, machineryLedgerDebtPoints(next))` (ledger debt points + 0.02 for overdue hours) when `inRegime`, and `coldStartFailureRisk(winterDiesel, freezing)` (0.25 for summer diesel at freezing) both capped at 0.6. | source-verified |
| Roll | `rollBreakdown(seed, day, phase, machineId, probability, yearIndex)` — dedicated `'machinery'` stream, keyed per machine/phase; live at `machinery-system.ts:502`. | source-verified |
| Breakdown result | sets `outOfService`, `readyTickAfterDays(ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; records a bounded spill; pauses the bound active/reserved order via `pauseWorkOrder(..., 'machine breakdown')`. | source-verified |
| Grounding | `machineGrounded(machine)` = condition < `GROUNDED_CONDITION` (40); live in `machinery-system.ts:343` (pause), `scheduler/index.ts` (dispatch/resume), `scheduler/capacity.ts` (capacity slots), `observe-views.ts` (observation). `machineWorkRateFactor` returns 0 below the threshold. | source-verified |
| Cold start | `coldStartFailureRisk` live in `machinery-system.ts:378`, `:2787`, `scheduler/machine-capability.ts:295`, `machinery.ts:1755`. Cold exposure loss is separate (`applyMachineColdExposure`, Night, capped per year, spared by active lay-up). | source-verified |
| Lay-up / odometer | `applyMachineOdometer` runs **every phase** in `createMachinerySystem` (line 723) and `accumulateMachineOdometerKm` is ruleset-agnostic; `applyMachineLayUp` runs at Night (line 727) and emits `MACHINE_LAY_UP_NOTICE`. Neither is exported (see verification.md), but both have live internal callers. | source-verified |
| Completion | `completeReadyRepairs` runs at line 277 on every phase: returns machines with `readyTick <= clock.ticks` to service, resumes only persisted `repairResumeWorkOrderIds` (gated on operator availability + trafficability), clears the ids, emits `REPAIR_COMPLETED`. | source-verified |
| No hidden auto-resume | a paused order without a stored resume id stays paused until `activate_work_order`; the observation surfaces a `paused_operator` alert naming `repair_machine` and `activate_work_order`. | source-verified |
| Shop path | `completeRepairJob` clears `outOfService`/`readyTick` but has no `repairResumeWorkOrderIds` capture and no resume call (MSH-32). | source-verified |

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | n/a | engine helpers are not tools. |
| Reachable | **Pass** | wear/breakdown run on every active order through the scheduler. |
| Executed | **Pass (source)** | every named helper has a live caller (verified by grep). |
| Effective | **Pass** | condition, hours and fuel grade genuinely change the odds; grounding blocks work and capacity. |
| Observable | **Pass** | `MACHINE_GROUNDED`, `SERVICE_DUE`, `MACHINE_COLD_EXPOSURE`, `IMPLEMENT_STRUCTURAL_BREAK`, plus `get_machinery_status` and observation `machines` slice (`grounded`, `coldStartRiskPct`, `readyTick`). |
| Settled | **Pass** | no cash directly; spill/fire liabilities post through separate once-keyed paths. |
| Repeatable | **Pass** | deterministic seeded stream per machine/phase/year. |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| `applyMachineWear` live caller | source-verified | pass — `machinery-system.ts:549,570` |
| `breakdownHazard` live caller | source-verified | pass — `:434` |
| `rollBreakdown` live caller | source-verified | pass — `:502` |
| `machineGrounded` live callers | source-verified | pass — scheduler + capacity + observation |
| `coldStartFailureRisk` live callers | source-verified | pass — `:378,:2787`, capability gate |
| Fuel/terrain/calibration uplifts | source-verified | pass (`fuelQualityUpliftPct`, `foulingWearUpliftPct`, `loaderOverloadWearUpliftPct`) |
| Breakdown pauses the bound order | source-verified | pass (`pauseWorkOrder(..., 'machine breakdown')`) |
| Ready tick return to service | source-verified | pass (`completeReadyRepairs`) |
| No hidden auto-resume | source-verified | pass — persisted resume list only |
| Shop-opened job resumes its paused order | source-verified | **fail (MSH-32)** |
| Odometer + lay-up live and ruleset-agnostic | source-verified | pass |
| Runtime breakdown → repair → resume | runtime-probed | **not re-probed** |
