# Stage 4 — Scheduling, capacity and fatigue: the 14-day ramp

**Stage verdict: Not functional for the advertised capacity/ramp loop.** `ONBOARDING_RAMP_DAYS = 14` and the 1.25×/1.5× multipliers are live, but only in `planChore` (the `assign_task` chore path). `capacityResourcesForState` — the single source consumed by the scheduler, dispatcher, activation and `get_action_capacity` — uses `crew = 1 + employed` with no ramp factor, and ordinary workers never receive the 12-point nightly fatigue recovery. Findings `FW-02` (Critical), `FW-03` (High), `FW-09` (High), `FW-06` (Medium).

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | Capacity and ramp helpers exported; `get_action_capacity` registered once (source-verified) |
| Reachable | PASS | Capacity derived from state; no caller-forged slot count (source-verified) |
| Executed | PASS | `runScheduler`, `createLaborSystem`, `runNightDomainPasses` all run in canonical tick order (source-verified) |
| Effective | FAIL | Ramp multiplier absent from capacity; fatigue has no nightly recovery (source-verified) |
| Observable + recoverable | FAIL | Ramp readout is the full window, not elapsed remaining; no enabling tool for fatigue recovery of hired hands (source-verified) |
| Settled + durable | PASS | Ramp day count is derived from persisted hire stamps across year boundaries (source-verified) |
| Repeatable + economical | FAIL | Fatigue locks workers out; ramp cost does not apply to work orders (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `ONBOARDING_RAMP_DAYS = 14`, peak +2 days | `src/farmbench/engine/labour-ramp.ts:4-15` | source-verified |
| Ramp window returns 0 at skill ≥ 0.8 | `src/farmbench/engine/labour-ramp.ts:38-49` | source-verified |
| Elapsed hire days computed across year boundary | `src/farmbench/engine/labour-ramp.ts:17-36`, `:51-62` | source-verified |
| ×1.25 onboarding and ×1.5 vague applied in `planChore` only | `src/farmbench/engine/task-assignments.ts:159-162`, `:788-798` | source-verified |
| `capacityResourcesForState` crew = 1 + employed, no ramp | `src/farmbench/engine/scheduler/capacity.ts:80-109` | source-verified |
| `phaseCapacity` crewHours has no ramp factor | `src/farmbench/engine/scheduler/capacity.ts:123-161` | source-verified |
| Scheduler/activation/dispatcher/readout all consume that same function | `src/farmbench/engine/scheduler/index.ts:390`, `src/farmbench/tools/registry-work-order-activation.ts:80`, `src/farmbench/runner/dispatcher.ts:377`, `src/farmbench/tools/registry/scheduler.ts:177` | source-verified |
| `5 × max(0, hours − 8)` lives in `updateWorkerDay` | `src/farmbench/engine/labor.ts:93-96` | source-verified |
| Night call uses 0 hours → no fatigue decrement | `src/farmbench/engine/labor-system.ts:734-740` | source-verified |
| Only −12 site is the `timeOffDays` branch | `src/farmbench/engine/labor-system.ts:713-725` | source-verified |
| Observation reports full ramp window, not remaining | `src/farmbench/engine/observe-alerts.ts:1487-1492` | source-verified |
| Design expects ramp in capacity and −12 at night | `plan-prompt/workers-04-field-worker.md:3,51`; `lat.md/machinery-labor.md:19-29` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `get_action_capacity` (domain `scheduler`, phase `*`) at `src/farmbench/tools/registry/scheduler.ts:170-177`; `assign_task` generated schema exposes `hours`/`duration`; `set_worker_schedule` exposes `timeOffDays` at `src/farmbench/tools/registry/labor.ts:606-644`.
- **Registration / availability predicate.** `capacityResourcesForState` is not a tool but a shared helper; its callers are registered once and gated by `availableToolsForState` (`src/farmbench/tools/registry.ts:498-517`).
- **Handler.** `get_action_capacity.invoke` at `src/farmbench/tools/registry/scheduler.ts:177` reports slots derived from `capacityResourcesForState`; `assign_task.invoke` computes effective hours through `planChore`.
- **Engine mutation.** `planChore` sets `effectiveHours`, `payCents`, `fatigueGain` (`src/farmbench/engine/task-assignments.ts:788-847`); `createLaborSystem.run` builds `hoursByOperator` from active orders at 2h/order/phase (`src/farmbench/engine/labor-system.ts:632-648`) and calls `updateWorkerDay` (`:736-740`).
- **Scheduler / Night caller.** Canonical order `src/farmbench/engine/tick.ts:26-45` places scheduler before labor; `runNightDomainPasses` at `src/farmbench/engine/labor-system.ts:583-614` runs delegation/performance/reliability/standing-duty passes. `advanceStandingDuties` (`src/farmbench/engine/workforce.ts:302-418`) also uses seeded attendance but does not touch ramp or fatigue.
- **Persisted state + invariants.** `WorkerState.hiredDay/hiredYearIndex/fatigue` persist; `day` and `yearIndex` are 1..365 / ≥0 in task and soil-test invariants; no fatigue-bound invariant at the hub (source-verified).
- **Observation / alert.** `readiness.crew` adds `payAccruedCents`, `payrollOverdueDays`, `rampDaysRemaining` from `crewPayRampProjection` (`src/farmbench/engine/observe-alerts.ts:1487-1492`, merged at `src/farmbench/engine/observe.ts:1829-1836`); no `rest` tool for hired hands — `rest_until_fit` is owner-only (`src/farmbench/tools/registry/labor.ts:495-500`).
- **Ledger / NAV settlement.** Ramp ×1.25 increases chore pay via `payCents` (`src/farmbench/engine/task-assignments.ts:800-803`), which settles to wages payable at Night (`src/farmbench/engine/labor-system.ts:865-869`) and cash via `pay_payroll`. No ramp effect on work-order wages.
- **Exact source symbols.** `ONBOARDING_RAMP_DAYS`, `onboardingRampDaysRemaining`, `elapsedHireDays`, `ONBOARDING_HOURS_MULTIPLIER`, `VAGUE_HOURS_MULTIPLIER`, `capacityResourcesForState`, `phaseCapacity`, `crewSlotsAfterReserves`, `updateWorkerDay`, `createLaborSystem`, `runNightDomainPasses`, `crewPayRampProjection`.
- **Evidence class.** All **source-verified** except the design-intent citation (**committed-artifact**). No runtime probe.

## Consequence

A capacity plan that ignores the ramp is **not visibly short**, because capacity never knew about the ramp. Chore-level economics do charge the ramp, but the dominant crop-work path does not. More severely, fatigue rises monotonically to the ≥90 `workerAvailable` cutoff with no nightly recovery, so a field worker who works long days becomes permanently unusable mid-season. See `FW-02`, `FW-03`, `FW-09`, `FW-06`.
