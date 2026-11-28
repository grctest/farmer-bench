# 05 — Task continuity and critical work

**Docs:** `lat.md/scheduler.md#Delegation and chore gating`, `lat.md/machinery-labor.md#Standing duties`. **Source:** `engine/delegation.ts#advanceDelegationNight`, `engine/workforce.ts#setStandingDuty`/`#advanceStandingDuties`, `engine/scheduler/capacity.ts`, `tools/registry/delegation.ts#reinstruct_task`/`#verify_task`, `engine/verification.ts#evaluateVerificationCheck`, `runner/rankability.ts#verificationRankabilityConsequence`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Delegated chores complete across nights | `advanceDelegationNight` advances state | guarded |
| Critical unreviewed work fails closed at Night | `evaluateVerificationCheck` → telemetry | guarded |
| Unverified work affects rankability | `VERIFICATION_EXCLUSION_REASON` excludes attempt | guarded |
| `reinstruct_task` on a terminal task | rejected; only non-terminal tasks accepted | guarded |
| Standing duties persist while owner down | `workforce.ts` duties keyed to workers, not owner availability | guarded |

## Verdict

**HELD.** No path found where unreviewed critical work silently counts as done. All cited symbols present in their cited files.
