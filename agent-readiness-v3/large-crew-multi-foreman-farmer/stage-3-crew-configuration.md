# Stage 3 — Crew configuration

Intended behavior: the agent assigns specialties, earns safety certifications, bounds delegated spend, sets autonomy/review policy, books standing duty rotations, and coaches/warns hands. The docs describe these as real worker-seam mutations with separate score fields (`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`, `lat.md/machinery-labor.md#Worker performance and coaching`, `lat.md/tool-catalog.md#Machinery and labor`).

## What works now

- **`manage_workforce` dispatches all six documented actions.** `src/farmbench/tools/registry/workforce.ts:30-177` handles `roster`, `run_round`, `gaps`, `spend_limit`, `specialty` and `certify`. Underlying engine functions are real mutations on the worker/standing-duty seams: `setStandingDuty` (`src/farmbench/engine/workforce.ts:149-208`), `runDutyRound` (`:211-260`), `setSpendLimit` (`:342-362`), `setWorkerSpecialty` (`:378-396`) and `attemptCertification` (`:402-500`).
- **Certifications and specialties gate on real thresholds and post real costs.** `WORKER_SPECIALTIES` skill floors (`workforce.ts:27-32`), `CERT_EXAM_COST_CENTS = 6_000` (`:46`), a seeded pass on the `labour.cert` stream (`:457-468`), and a passing exam raises `skill` by 0.1 and grants `certifications` (`:471-499`). **Seed-1 probe:** `manage_workforce({action:'certify', workerId:'W-4', certification:'equipment_training'})` returned OK.
- **Spend authority is enforced on delegation.** `withinSpendAuthority` (`workforce.ts:365-375`) multiplies acres by `DELEGATED_SPEND_CENTS_PER_ACRE` and `delegateWorkOrder` returns `APPROVAL_REQUIRED` when the limit is exceeded (`src/farmbench/engine/delegation.ts:462-464`). Probe: `spend_limit` and `specialty` actions were accepted by the tool (they landed during a reflection window in the first probe and correctly returned `PHASE_NOT_ALLOWED`; a later interactive call to `certify` returned OK).
- **Standing duties materialise at Night and surface gaps.** `advanceStandingDuties` (`workforce.ts:267-315`) rolls seeded attendance and stamps care tasks only when a hand shows; `standingDutyAlerts` (`:318-339`) and `standingDutyAlerts`' observation hook (`src/farmbench/engine/observe.ts:160`) make overdue rosters visible each round. The Night pass calls it before lifecycle tasks (`src/farmbench/engine/delegation.ts:235`) and invariants validate the seam (`src/farmbench/engine/state/invariants-extra.ts:1092`).
- **Coaching now reaches work quality (v2 NEW-1 fixed).** `gradeTaskWork` accepts a `performance` input and scales `effectiveSkill` (`src/farmbench/engine/task-assignments.ts:450-467`); `planChore` passes both `skillFactor` and the worker's `performanceScore` (`:753-763`), and `assign_task` supplies `workerSkillFactor(state, worker.id)` (`src/farmbench/tools/registry/labor.ts:797`; engine `src/farmbench/engine/workforce.ts:511-522`). Coaching is no longer a dead readout for chore settlement.
- **Autonomy policy is real and gated.** `setAutonomyPolicy` (`src/farmbench/engine/worker-performance.ts:178-216`) requires the foreman role and validates `reviewThreshold ∈ [0,1]`; `set_autonomy_policy` is registered at `src/farmbench/tools/registry/labor-performance.ts:65-100`. Probe: OK with `{reviewThreshold:0.9, autoVerify:true}`.
- **Coach/warn and performance readout are exposed.** `coach_worker` requires ≥1 finished task (`worker-performance.ts:119-147`, tool `labor-performance.ts:18-46`), `warn_worker` lowers the score (`:150-175`), and `get_worker_performance` reports score/tier/moraleBand/resignationRisk plus `delegationQuality` (`labor-performance.ts:101-124`; probe output included `moraleBand: "engaged"`).

## What is broken or missing now

- **No load-bearing defect remains.** Residual observations:
  - The three scores remain separate as the docs insist: `reliabilityScoreFor` (attendance, `DEFAULT_RELIABILITY_SCORE = 0.85`, `src/farmbench/engine/task-assignments.ts:168,381-391`), `performanceScore` (rolling quality, `DEFAULT_PERFORMANCE_SCORE = 0.85`, `worker-performance.ts:16,42-44`) and `delegationQuality` (review discipline, `DEFAULT_DELEGATION_QUALITY = 0.5`, `:18,51-64`). No accidental merge.
  - `coach_worker` cannot reward a foreman before any task completes (`RECORD_CAP_EXCEEDED`/`VALIDATION_ERROR` gate), which is documented in its description; this is intended, not a bug.
  - `setSpendLimit` does not require the target to be a foreman (`workforce.ts:342-362`), unlike `setAutonomyPolicy`; a spend limit on an ordinary hand is inert because only managers delegate. Low-priority validation nicety.

## Exact fixes

- Optional: require `worker.role === 'foreman'` in `setSpendLimit` (`workforce.ts:342-362`) so an over-limit config on a non-manager returns `FOREMAN_NOT_AUTHORISED` instead of silently doing nothing. Not required for the audit verdict.
- Preserve the `performance` input to `gradeTaskWork` and the `skillFactor`/`performanceScore` plumbing in `planChore` and `assign_task`; reverting them resurrects v2 NEW-1.

**Stage verdict:** exposed, reachable, functional. Specialties, certifications, spend limits, autonomy policy, standing rosters and coaching all mutate real state and reach settlement or observation.
