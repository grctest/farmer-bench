# Stage 5 - Task assignment and review/delegation authority

Stage verdict: **Partially functional**.

Stock chores bind through `TASK_KIND_SPECS`/`planChore` and are reviewed as lifecycle tickets; herd-work sessions bind the stockperson through `stockOperatorQualified`. Standing duty rounds produce no ticket, so no review reaches them.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Chore binding | `planChore` with the stockperson hard gate for `night_check`/`lambing_watch`/`feeding_assist` (task-assignments.ts:886-1125).
| Herd sessions | `manage_herd_work` mutating actions require `stockOperatorQualified` (herd-work.ts:105-120).
| Review | [[src/farmbench/engine/delegation.ts#verifyTask]] reviews lifecycle tickets; [[src/farmbench/engine/delegation.ts#advanceDelegationNight]] fails critical unreviewed work closed (423-520).
| Foreman allowlist | [[src/farmbench/engine/delegation.ts#FOREMAN_TASK_ALLOWLIST]] (524-534): `feeding_assist` delegable; night chores are not.
| Duty rounds | [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] writes `DutyCompletionRecord` directly (662-822).
| Rollback | A rejected chore returns before any ticket or hours seam is written (labor.ts:1277-1387).

## Findings

- **STK-03 (Medium)** - standing duty rounds bypass the review lifecycle; a health-sensitive `vaccinate`/`vet` round has no owner or foreman review.
