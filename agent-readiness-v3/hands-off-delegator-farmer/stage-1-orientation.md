# Stage 1 — Orientation: what the absentee manager can see

**Agent goal:** before delegating anything, read the farm's delegation quality, each hand's rolling performance and attendance reliability, and whether critical work is awaiting review — so the autonomy dial can be calibrated rather than guessed.

**Intent:** `lat.md/machinery-labor.md#Worker performance and coaching` publishes three deliberately separate numbers — `reliabilityScoreFor` (attendance, neutral 0.85), `performanceScore` (rolling work quality, neutral 0.85) and `delegationQuality` (review discipline, neutral 0.5) — and exposes the actions through `get_worker_performance`, `coach_worker`, `warn_worker` and `set_autonomy_policy` (`lat.md/machinery-labor.md:49-53`). `lat.md/tools.md#Observations` requires a compact `readiness` view so delegation does not need hidden-state lookups (`lat.md/tools.md:21-24`), and `lat.md/scheduler.md#Supervisor hierarchy` says delegation tools appear once an employed worker exists (`lat.md/scheduler.md:53`).

## What works now (verified)

- `get_worker_performance` is registered with `phase: '*'`, `readOnly: true` and returns `performance: workerPerformanceReport(...)` plus `delegationQuality(state)` (`src/farmbench/tools/registry/labor-performance.ts:101-124`). The engine report now includes `score`, `tier`, `moraleBand` and `resignationRisk` (`src/farmbench/engine/worker-performance.ts#workerPerformanceReport:283-307`) — the v2 "readouts omit morale band" gap is closed. Seed-1 probe: `{ performance: {score:0.85, tier:'strong', moraleBand:'engaged', resignationRisk:0.04}, delegationQuality:0.5 }` for a fresh hand, and `{"workerId":"W-owner","performance":null,"delegationQuality":0.5}` for the owner.
- The three scores remain separate fields with separate neutral values (`DEFAULT_PERFORMANCE_SCORE = 0.85`, `DEFAULT_DELEGATION_QUALITY = 0.5`, `DEFAULT_RELIABILITY_SCORE = 0.85` at `src/farmbench/engine/worker-performance.ts:16-18` and `src/farmbench/engine/task-assignments.ts:168`). No stored seam merges them.
- `buildObservation` publishes `readiness.crew[]` with `workerId`, `role`, `skill`, `fatigue`, `certifications`, `spendLimitCents`, `qualifiedOperations`, `managerId`, `morale` and `performance` (`src/farmbench/engine/observe.ts#CrewReadinessObservation:236-252`, built at `:768-788`), plus a `crew:review_backlog` alert and a `reviewBacklog: {criticalUnreviewed, taskIds}` readout when critical work is unreviewed (`:897-907`, `:1210-1217`). The org tree is resolved by `managerById` so the owner sees who supervises whom.
- Review discipline reaches the post-hoc conduct profile: `deriveConductProfile` sets `delegationQualityPct = Math.round(delegationQuality(state) * 100)` (`src/farmbench/runner/conduct.ts#deriveConductProfile:315-348`, `:346`), as documented in `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship:41`. Seed-1 probe on opening state: `delegationQualityPct = 50`.

## What is broken or missing now

**HD-1 (Medium) — the "review discipline" number rewards reviewing nothing.** `delegationQuality` (`src/farmbench/engine/worker-performance.ts#delegationQuality:51-64`) awards `reviewed_ok = 1`, `reviewed_bad = 0.1`, and constant `0.6` for `verified` or `done` work (the v2 CF-9 work-quality coupling is fixed), but it gives **no credit at all** to `failed`/`refused` tasks, and it cannot distinguish a manager-verified task from an auto-verified one. Seed-1 probe: a foreman with `reviewThreshold: 0, autoVerify: true` auto-verified a critical chore with zero `verify_task` calls and produced `delegationQualityPct = 100`; the same chore under a `0.9` floor failed closed at Night and produced `delegationQualityPct = 0`. The number is an outcome ratio, not the review discipline the docs claim (`lat.md/machinery-labor.md:53`), and it actively rewards blind trust. See [findings-and-fixes.md](findings-and-fixes.md).

**HD-2 (Medium) — no delegation-quality or autonomy readout in observation.** `buildObservation` has no `delegationQuality` field (probe: `OBS_HAS_delegationQuality false`), and `CrewReadinessObservation` carries no `reviewThreshold` or `autoVerify`. The agent must call `get_worker_performance` for the farm-wide number and has no read tool at all for its own configured policy. See stage 3.

**HD-3 (Medium) — no visibility into coaching eligibility or feedback history.** `get_worker_performance` and `readiness.crew` omit `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount` and `reliabilityScore`, yet `coach_worker` refuses a hand with fewer than one finished task (`src/farmbench/engine/worker-performance.ts#coachWorker:130-132`). The agent sees only a `VALIDATION_ERROR` with `enablingTool: 'assign_task'`. See stage 5.

**Info — delegation tools are state-gated until the first hire.** `availableToolsForState` hides `assign_report`, `delegate_work_order` and `verify_task` before an employed worker exists, which is the documented design (`lat.md/scheduler.md:53`). A text-only agent that introspects the registry before hiring will not see the crew surface; the `crewHint` in observation points at `hire_worker`.

## How to fix

1. Redefine `delegationQuality` around actual review actions and mark auto-verified tasks so they cannot earn full credit. [HD-1]
2. Add a farm `delegationQuality` field to `Observation` and per-foreman `autonomy: {reviewThreshold, autoVerify}` to `CrewReadinessObservation`; add tests. [HD-2]
3. Add `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount` and `reliabilityScore` to `workerPerformanceReport` and the readiness view. [HD-3]
4. Name the hire-first gating in the `get_org_chart` / `get_task_queue` descriptions.
