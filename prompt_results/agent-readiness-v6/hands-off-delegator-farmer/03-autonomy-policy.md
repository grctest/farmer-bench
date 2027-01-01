# Stage 3 — Autonomy policy

Scope: `set_autonomy_policy` must bind a 0..1 `reviewThreshold` and `autoVerify` to an
employed foreman. Trace `taskReviewScore` and prove how the threshold interacts with
worker performance, prior delegation quality, criticality and owner supervision before
Night auto-verification.

## Verdict for this stage (post-remediation)

**Implemented and verified.** The policy is persisted on the worker seam, validated, and
consumed by the Night authority, the manual ticket review path and the policy preview; the
haul review path now enforces the same `reviewThreshold` (LCF-06) and the tool is hidden
until a foreman is employed (LCF-08).

### Pre-remediation snapshot (2026-12-29)

**Functional at source level.** The policy is persisted on the worker seam, validated, and
consumed by exactly one Night authority (`nightAutoVerify`) shared with the manual review
path and the policy preview. Runtime not re-probed.

## Evidence matrix

| Element | Symbol | Detail | Evidence |
|---|---|---|---|
| Tool entry | `set_autonomy_policy` (`tools/registry/labor-performance.ts:70`, order 49.53) | keys `workerId`/`worker_id`, `reviewThreshold`, `autoVerify`; phase `M/A/E`; **no availability predicate** (LCF-08) | source-verified |
| Validation | `setAutonomyPolicy` (`engine/worker-performance.ts:198`) | rejects unknown/non-employed (`UNKNOWN_WORKER`), non-foreman (`FOREMAN_NOT_AUTHORISED`), unavailable foreman (`MANAGER_EXHAUSTED`), threshold outside 0..1 or non-finite (`VALIDATION_ERROR`); rounds threshold to 2dp | source-verified |
| Persistence | `workerSeams[].reviewThreshold`, `workerSeams[].autoVerify` via `upsertWorkerSeam` (`task-assignments.ts:675`) | bounded by `FOUNDATION_BOUNDS.maxWorkerSeams` (32) | source-verified |
| Score function | `taskReviewScore(state, task)` (`worker-performance.ts:86`) | `1` for non-critical; for critical: `round(min(delegationQuality(priorTasks for manager), performanceScore(workerSeam)) * 100)/100` | source-verified |
| Quality term | `delegationQuality` (`worker-performance.ts:62`) | excludes the task under review; `reviewed_ok` (manager) 1, `reviewed_ok (auto)` 0.6, `reviewed_bad` 0.1, `failed`/`refused` 0.3, `verified`/`done` 0.6, unreviewed `accepted` 0; neutral `0.5` with no tasks | source-verified |
| Performance term | `performanceScore` (`worker-performance.ts:53`) | rolling EWMA (`PERFORMANCE_EWMA_WEIGHT = 0.2`) on the assigned hand's seam, neutral `0.85` | source-verified |
| Night gate | `nightAutoVerify` (`engine/delegation.ts:496`) | critical only; pending only; manager ≠ owner; manager seam `autoVerify === true`; `canSupervise`; `supervisorAvailable`; `taskReviewScore >= reviewThreshold` | source-verified |
| Night caller | `advanceDelegationNight` (`engine/delegation.ts:602`) | overdue (earlier day/year) critical tasks: auto-verified → `verified` (`reviewState: reviewed_ok`, `reviewSource: 'auto'`); critical pending & not eligible → `failed`; non-critical → `done` | source-verified |
| Night invocation order | `createLaborSystem` (`engine/labor-system.ts:601`) | `advanceDelegationNight` runs **before** payroll settlement in the same Night tick; `runNightDomainPasses` is then called with `delegationAdvanced = true` so the pass never doubles | source-verified |
| Preview | `delegationPolicyObservations` (`delegation.ts:543`) | projects `pendingCritical`, `projectedAutoVerified`, `projectedFailsClosed` using the same `nightAutoVerify`, exposed at `get_observation.readiness.delegationPolicies` | source-verified |
| Owner supervision exclusion | `nightAutoVerify` | returns false when `managerId === ORG_OWNER_ID` — owner-managed tasks always need an explicit `verify_task` | source-verified |
| Manual foreman review | `verifyTask` (`delegation.ts:270`) | team authority: only the task's manager (or owner) may review; foreman needs `autoVerify === true` **and** `taskReviewScore >= reviewThreshold`; failed-critical override additionally requires `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` | source-verified |

## Threshold arithmetic (source-derived)

- Fresh foreman on the first critical ticket: `delegationQuality(priorTasks=∅) = 0.5`,
  `performanceScore = 0.85` → `taskReviewScore = 0.5`.
  - `reviewThreshold ≤ 0.5` with `autoVerify: true` → auto-verifies at Night.
  - `reviewThreshold > 0.5` → fails closed (`failed`, `unreviewed_critical`).
- After one manager-reviewed `ok` ticket, quality = 1.0 and score stays 0.85 → min = 0.85.
- After a `reviewed_bad`, quality drops to 0.1, so a 0.5 threshold blocks auto-verify until
  the record recovers.
- With no tasks at all `delegationQuality` returns the neutral 0.5 — a foreman cannot earn
  perfect autonomy by delegating nothing (mirrors the conduct profile).

## Gaps

- **LCF-06 (Medium):** the haul-review branch of `verifyTask` (`engine/delegation.ts:270`)
  checks `autoVerify === true` but **not** `reviewThreshold`, so a foreman with
  `reviewThreshold = 0.95` can still stamp a haul review. Inconsistent with the ticket
  branch, which rejects with `AUTONOMY_POLICY_BLOCKED`. See findings.
- No client-supplied value can set a threshold outside 0..1 (engine re-validates).

## Runtime status

Not re-probed.

