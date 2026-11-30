# Field worker — verification record (re-run 2026-11-28)

## Method

Source-first audit of current `src/` at `HEAD = b170effb`: registry entries → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for a live caller. Design intent was read from non-test `lat.md/`, `README.md`, `CHANGELOG.md`; `plans/`/`deferred/` were not used for current status. `lat search` was unavailable (no LLM key); direct reads and `lat locate`-style lookup were used.

## Evidence classes

- `source-verified` — claim traced to a current `file:symbol/line` in `src/`.
- `committed-artifact` — dated published artifact or ledger note; not proof of today's runtime behavior.
- `runtime-probed` — none; no fixed-seed public-dispatcher probe was authorized.
- `historical` — prior-audit claim retained only to mark it stale/resolved.

## Probe configuration

Seed / ruleset / opening scenario / horizon: **not applicable** (no runtime evidence used). No `bun test`, full check chain, or live model provider was run.

## Verified symbol coverage

All section-4 symbols were located in current source and cited in stage matrices: `WorkerState`, `workerAvailable`, `updateWorkerDay`, `settleWorkerPay`, `createLaborSystem`, `runNightDomainPasses` (module-private), `rollInjury` (private), `ONBOARDING_RAMP_DAYS`, `FIELD_WORK_MIN_SKILL`, `VAGUE_HOURS_MULTIPLIER`, `TASK_KIND_SPECS`, `noShowProbFor`, `capacityResourcesForState`, `workerSkillFactor`, `WORKER_SPECIALTIES`, `moraleBand`, `resignationRisk`, `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `delegateWorkOrder`, `verifyTask`, `laborToolEntries`, `laborPayrollToolEntries`, `laborPerformanceToolEntries`, `workforceToolEntries`, `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. `soil-test.ts` uses `availableAt` + `soilTestResultAvailable` (read-gate).

## Recently resolved / now-fixed (still fixed)

- Prior union-of-all-bands wage bug → fixed: per-role band via `ROLE_WAGE_BAND`.
- Prior "buildObservation omits ramp day" → fixed: `readiness.crew[].rampDaysRemaining` via `crewPayRampProjection`.
- Night recovery no longer skipped merely for booked day hours → fixed (still conditional on overtime/injury/night-work).
- `labor-management.ts` (American spelling) is absent; British `labour-management.ts` is the single live hiring authority (documentation drift).

## Verdict basis

Technical support: **Partially functional** — role/band/ramp/fatigue/soil-test read-gate present; 1.5× capacity, conditional recovery and two-phase settlement remain. Economic result: **Not established** — source-only; no fixed-seed 365-day dispatcher run. A source-only audit establishes defects and doc drift but cannot claim dispatcher success.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/community.ts`, `src/farmbench/engine/crew-morale.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labor.ts`, `src/farmbench/engine/labour-management.ts`, `src/farmbench/engine/labour-ramp.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/task-assignments.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/worker-performance.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/registry/labor-performance.ts`, `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/workforce.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 7 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
