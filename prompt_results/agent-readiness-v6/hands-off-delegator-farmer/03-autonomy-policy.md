# Stage 3 — Autonomy policy

Public tool: `set_autonomy_policy {workerId, reviewThreshold 0..1, autoVerify}`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night caller | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `set_autonomy_policy` (`labor-performance.ts:69-106`), M/A/E, defaults threshold 0.5, `autoVerify = input===true` | engine binds only to employed foreman | `setAutonomyPolicy` | consumed at Night (below) | `workerSeams.reviewThreshold/autoVerify` | rejection names `promote_worker` or `hire_worker` | none (no cash benefit, by design) | `engine/worker-performance.ts#setAutonomyPolicy:191-229` | SV — pass |
| Executed | validation: employed + `role=foreman` else `FOREMAN_NOT_AUTHORISED`; finite 0..1 else `VALIDATION_ERROR`; rounding to 2dp | — | `upsertWorkerSeam` | — | seam persists across ticks | `get_worker_performance` republishes threshold/null + autoVerify | — | `worker-performance.ts:197-220` | SV — pass |
| Effective | threshold math (see trace) | — | `taskReviewScore = min(delegationQuality(prior tasks), performanceScore(hand))`, rounded 2dp; non-critical = 1 (`:85-99`) | `advanceDelegationNight` auto-verifies critical only if `managerSeam.autoVerify`, `manager≠owner`, `reviewState===undefined`, score ≥ floor (`delegation.ts:443-462`) | one-time: verified tasks skip (`status verified/failed` early-return `:429-435`) | auto = `reviewed_ok/reviewSource:auto`; failure recorded `unreviewed_critical` | failure ordering before payroll (Stage 6) | `engine/worker-performance.ts#taskReviewScore`, `#delegationQuality:61-77`; `engine/delegation.ts#advanceDelegationNight:420-503` | SV — **partial, H88-02** |
| Reachable | Night caller live | — | — | `labor-system.ts#createLaborSystem` calls `advanceDelegationNight` at Night before payroll (`:954-957`) and in `runNightDomainPasses` (`:826`); then `advanceWorkerPerformanceNight` (`:828`) | — | notices via verification outcomes | — | SV — pass |

## Trace — the effective ceiling (H88-02)

`delegationQuality` awards: manager `reviewed_ok` = 1.0, **auto**
`reviewed_ok` = **0.6**, `reviewed_bad` = 0.1, failed/refused = 0.3,
verified/done = 0.6 (`worker-performance.ts:68-74`); empty history = 0.5.
`taskReviewScore` excludes the task under review (`:94-98`). Therefore:

- First critical task on a fresh crew: score = min(0.5, 0.85 default perf) =
  **0.5**. Any threshold > 0.5 fails closed.
- A crew whose prior successes are all auto-verified asymptotes to quality
  **0.6**; thresholds in (0.6, 1] are unreachable without manager-reviewed
  successes, and `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`
  (`delegation.ts:41`) is likewise unreachable via the auto path.

The 0..1 dial is thus effectively binary (≈0.5/0.6) for a genuinely hands-off
operator — exactly the persona under audit. Fail-closed is safe, but the
advertised calibration range is misleading. Medium.

**Stage verdict: Partially functional (H88-02).** Runtime not re-probed.
