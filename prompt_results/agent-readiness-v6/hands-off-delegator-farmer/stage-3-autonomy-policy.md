# Stage 3: autonomy policy (hands-off delegator, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Effect | Evidence |
|---|---|---|---|---|
| Exposed | `set_autonomy_policy` | `tools/registry/delegation.ts#delegationToolEntries` | binds `reviewThreshold` 0..1 and `autoVerify` to a foreman | source-verified |
| Effective | `taskReviewScore`, `performanceScore`, `delegationQuality` | `engine/worker-performance.ts` | threshold vs worker performance, prior quality, criticality | source-verified |
| Executed | `advanceWorkerPerformanceNight`, `advanceDelegationNight` | `engine/worker-performance.ts`, `engine/delegation.ts` | one-time Night scoring before payroll | source-verified |
| Recoverable (gap) | rankability consequence | `runner/rankability.ts:37-49` reads only behind-the-machine verification | D-01 | source-verified |

## Trace

`set_autonomy_policy` binds a bounded threshold and `autoVerify` flag to an employed foreman and persists the policy. `taskReviewScore` combines worker performance, prior delegation quality, criticality and owner supervision; `advanceDelegationNight` applies it once per task before payroll. The calibration math is live, but failed or critical unreviewed delegated work never changes `extendedSystems.verification` rankability telemetry (D-01, High), so the "trust with guardrails" edge has no scoring consequence.

Finding link: [D-01](../findings-and-fixes.md#d-01--delegated-task-review-outcomes-never-feed-rankability-verification-telemetry).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
