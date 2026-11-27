# Stage 8 — Performance, coaching and autonomy

**Stage verdict: Partially functional.** Performance tiers, coaching, warnings and autonomy policy persist on worker seams and feed `workerSkillFactor`; a failed `verify_task` review is recoverable via owner reopen.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` exposed once (source-verified) |
| Reachable | PASS | Employed worker and manager authority (source-verified) |
| Executed | PASS | Performance stored on seam (source-verified) |
| Effective | PASS | `workerSkillFactor` reads `performanceScore` (source-verified) |
| Observable | PASS | Read tool exposes score/tier (source-verified) |
| Settled | PASS | No direct ledger effect (source-verified) |
| Repeatable | PASS | Night performance pass advances (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerPerformanceTier` / `coachWorker` / `warnWorker` / `setAutonomyPolicy` | `src/farmbench/engine/worker-performance.ts:41,132,163,191` | source-verified |
| `workerSkillFactor` reads seam `performanceScore` | `src/farmbench/engine/workforce.ts:1114-1132` | source-verified |
| `advanceWorkerPerformanceNight` live | `src/farmbench/engine/labor-system.ts:688` | source-verified |
| Autonomy gate `AUTONOMY_POLICY_BLOCKED` | `src/farmbench/engine/delegation.ts:285-297` | source-verified |

## Full trace

- **Public tool + schema.** `laborPerformanceToolEntries` at `labor-performance.ts:19-113`. _[source-verified]_
- **Handler.** `coachWorker`/`warnWorker` adjust `performanceScore`; `setAutonomyPolicy` sets `autoVerify`/`reviewThreshold`. _[source-verified]_
- **Engine mutation.** `workerSeams.performanceScore`, `.autoVerify`, `.reviewThreshold`. _[source-verified]_
- **Scheduler / Night.** `advanceWorkerPerformanceNight` decays/adjusts scores nightly. _[source-verified]_
- **Observation.** `get_worker_performance` returns score and tier. _[source-verified]_
- **Ledger / NAV.** No cash path; withheld pay released through `verifyTask`. _[source-verified]_
- **Exact symbols.** `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `workerSkillFactor`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Performance and autonomy are live for field work through the underlying worker seam; ramp status and performance are distinct fields. No stage-specific defect.
