# Stage 5 — Crew readiness

## Question

Does crew readiness mirror the herd's per-chore detail, or is it only a coarse capability summary?

## Intended contract (docs)

`lat.md/tools.md#Observations` says readiness reports each employed hand's role, skill, fatigue and certifications "alongside per-herd care-due reasons, so delegation and daily chores do not need hidden-state lookups." `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` describes standing duties materialised by `advanceStandingDuties` and exposed through `manage_workforce`.

## What works

- Seed-1 probe hired a livestock worker (`hire_ok: true`) and saw exactly one crew entry. Its fields (`crew_entry_keys`) are: `workerId, role, skill, fatigue, managerId, morale, performance, certifications, spendLimitCents, qualifiedOperations` (`src/farmbench/engine/observe.ts#CrewReadinessObservation:239-256`, built at `:792-812`). This is a real, live capability summary — `qualifiedOperations` is derived from `operatorQualifiedForOperation` and performance from `workerPerformanceReport`.
- Overdue standing duties are computed by `standingDutyAlerts` (`src/farmbench/engine/workforce.ts:328-350`), surfaced as generic alerts in `buildObservation` (`observe.ts:954`) and as structured `overdue`/`gaps` data in `manage_workforce` (`src/farmbench/tools/registry/workforce.ts:97-115`).

## What is broken or missing for an AI agent

- **Crew readiness has no due chore, no due day, and no tool.** Probe `crew_has_due_chore_or_day: false`; none of the ten keys names a task, duty or day. It reports what a worker *can* do, never what is *due*.
- The only crew-level "what is due" signal lives outside `readiness`: a generic alert (`Standing {task} duty overdue`) and `manage_workforce action=gaps`. In the seed-1 crew-duty probe the duty auto-completed each night (`completions:2`, `overdue:[]`), so `overdue_alerts: []` — yet `readiness.crew` still exposed no due information. An agent that reads only `readiness` cannot tell whether a hand owes a chore today.
- This is asymmetric with `readiness.herdCare`, which at least names reason strings. The doc's "alongside per-herd care-due reasons" implies a symmetry that does not exist: herd care gets coarse reasons, crew gets no due concept at all.

## Fix

1. Add `dueDuties` to `CrewReadinessObservation`, populated from `standingDutyAlerts(state)` and `standingDutiesFor(state)` with `task`, `dueDay`, `intervalDays`, `workerId`, and `enablingTool: 'manage_workforce'` (`action:'run_round'`).
2. Add a `crewHint` (already computed as `crewStrategyHint(state)` at `observe.ts:1228`) into `readiness.crew` so a no-crew farm names `hire_worker` via readiness rather than only via a top-level field.
3. Add a seed-1 probe asserting an overdue standing duty appears in `readiness.crew[].dueDuties`.

## Evidence citations

`src/farmbench/engine/observe.ts#CrewReadinessObservation:239-256`, `#buildObservation:792-812,954,1228`; `src/farmbench/engine/workforce.ts#standingDutyAlerts:328-350`; `src/farmbench/tools/registry/workforce.ts:49-115`; seed-1 probes `probe.ts` `stage5_crew` and `probe-crew-duty.ts` (`crew_keys`, `crew_has_due_or_chore_or_day`, `gaps_data`, `overdue_alerts`); `lat.md/tools.md#Observations`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`.
