# Stage 1 — Orientation (depth, roster, fatigue and pay state)

## Intended behavior

The agent must be able to see the labour market and its own crew before committing to a hiring plan: market depth (candidate count), the current roster with skills/fatigue/morale, and the wage/pay position. Design intent lives in `lat.md/machinery-labor.md#Hiring, morale, and comp` (market depth from `hireMarketPoolSize`/`hireSurgeMultiplier`, candidate skill from `hireMarketCandidate`, ramp from `onboardingRampDays`) and `lat.md/machinery-labor.md#Labor`. `lat.md/scheduler.md#Capacity` states crew is the binding work-order resource. `lat.md/tool-catalog.md#Observation and memory` promises observation tools that ground the agent. `lat.md/agent-readiness.md` records the post-v2 fix that a fresh farm gets a `crewHint` pointing at `hire_worker` and that labour-tool rejections name the enabling tool.

## What works now

- `get_observation` (phase `*`, read-only) returns `crewHired`, `crewHint`, `allowExternalLabor`, `capacity.crewSlots`, and `readiness.crew` per employed hand — `workerId`, `role`, `skill`, `fatigue`, `morale`, `performance`, `certifications`, `qualifiedOperations` (`src/farmbench/engine/observe.ts:768-788`, `:1081-1091`, `:1152-1155`, `:1209`). Seed-1 probe on a fresh farm: `crewHired: 0`, `crewHint: "crew: 0 hired; a solo run is viable — hire_worker and delegation are optional"`.
- `get_hire_market` (phase `*`, read-only, closed schema) returns `poolSize`, the candidate list and `crewHint` (`src/farmbench/tools/registry/labor.ts:486-537`). Probe: pool 12 off-peak, 9 planting, 7 harvest; index 0 skill 0.95, reliability 0.774, wage 2070c.
- Hire-first gating is discoverable: `assign_task` with no crew returns `NO_CREW` with `enablingTool: 'hire_worker'` (probe confirmed; availability predicate at `src/farmbench/tools/registry/labor.ts:678-680`, rejection path in dispatcher). `get_action_capacity` reports crew and slots (`src/farmbench/tools/registry/scheduler.ts:149,224`).
- Wage/payroll totals are reachable through `get_upcoming_obligations` and `Observation.cashFlow`, but see the defect below.

## What is broken or missing now

- **SH-3 (High): the wage bill the agent must see is not observable.** `upcomingObligationItems` filters every item whose due ordinal is before today (`src/farmbench/engine/finance/obligations-night.ts:63-75`). The payroll due date is stamped on the first Night that wages accrue, so from the following morning onward the unpaid-wages item is filtered out as "past" even though `overdue=true` is set (`:77-103`). Seed-1 probe with `wagesPayableCents = 37000` and `payrollDueDay = 1` on day 4: `get_upcoming_obligations` returned `items: []`, `totalCents: 0`, `overdueCents: 0`, and `Observation.cashFlow.payableCents: 0`. This contradicts `lat.md/finance.md#Obligations, tax, and bankruptcy`, which says wages payable feed the payable wall and the high-severity finance alert. The agent cannot see the compounding deadline it is supposed to respect.
- **SH-6 (Medium): no consolidated pay/fatigue/morale readout.** `readiness.crew` shows fatigue and morale but not accrued pay, payroll due day or onboarding state; `get_worker_performance` with no `workerId` returns `{workerId:"", performance:null, delegationQuality:0}` (probe). The agent must correlate several tools to assemble a crew picture.

## Exact fixes

- SH-3: in `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts:63-103`), bypass the `ordinal < start` floor for the payroll item — emit a `payroll-now` item whenever `wagesPayableCents > 0` regardless of the stored due date, with `overdue = (payrollOverdueDays ?? 0) > 0` and the live amount — so `Observation.cashFlow` and the `finance` alert see it. Add a seed-1 regression asserting a non-zero payable after the due day passes.
- SH-6: extend `CrewReadinessObservation` (`src/farmbench/engine/observe.ts:768-788`) with `payAccruedCents`, `payrollOverdueDays` and onboarding state, and let `get_worker_performance` default to all employed hands when `workerId` is omitted.
