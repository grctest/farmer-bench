# Stage 6: failure modes (hands-off delegator, v6 re-run)

**Verdict:** Not functional for automatic Night cover. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Executed | `advanceDelegationNight` | `engine/delegation.ts` | critical unreviewed failure, withheld pay, notices | source-verified |
| Effective | performance scoring | `engine/worker-performance.ts#advanceWorkerPerformanceNight` | one-time Night advance before payroll | source-verified |
| Recoverable | `assign_task`, `delegate_work_order`, `rest_until_fit`, urgent hiring | labor/wellbeing registries | `isOwnerUnavailable`/`ownerRecoveryGuidance` live | source-verified |
| Reachable (gap) | Night emergency resolver | `resolveNightEmergency` (`engine/labour-management.ts:273`) called only by `tools/registry/labor.ts:1609` | no Night domain call | D-02 |

## Trace

`advanceDelegationNight` applies critical-unreviewed failures, withheld pay and notices, and `advanceWorkerPerformanceNight` scores once before payroll; `assertDelegationState` guards retries. Owner-unavailable recovery alternatives are registered with visible urgency premiums, and `isOwnerUnavailable`/`ownerRecoveryGuidance` feed dispatcher and observation. However `resolveNightEmergency` has no caller in `runNightDomainPasses` (`engine/labor-system.ts`), so an absentee manager cannot rely on the farm to resolve cover overnight (D-02, Medium) — the guardrail is an explicit Evening decision.

Finding link: [D-02](../findings-and-fixes.md#d-02--owner-unavailable-emergency-cover-is-caller-invoked-not-a-night-domain-pass).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
