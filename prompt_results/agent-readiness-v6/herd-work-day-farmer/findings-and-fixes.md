# Findings and fixes - herd-work-day-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| HW-01 | Medium | `schedule` posts the session cost immediately but creates no work order or activation path, so an uncompleted session is sunk cash. | **source-verified**: `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` posts `labor`/`cash` and appends a session record only; completion requires a separate `weigh`/`trim`/`drench` call. | Defer the ledger posting until the session is completed (charge in `runWeighSession`/`runHoofTrimSession`/`runDrenchDecision`), or create a scheduler order with an activation path and refund on cancel. | Positive: booking without completing leaves cash unchanged. Negative: current code debits at booking. |
| HW-02 | Medium | Caller `skill`/`operatorSkill` is ignored but only echoed on the operator rejection, not on success. | **source-verified**: `src/farmbench/tools/registry/herd-work.ts:105-115` computes `ignoredOperatorArgs` and includes it only in the `OPERATOR_NOT_QUALIFIED` payload. | Include `ignoredArgs` in every success payload when the caller supplied skill args, matching other tools' echo contract. | Positive: a successful session reports `ignoredArgs:['skill']`. Negative: current success payload is `{id}` only. |

## Resolved items re-checked (not re-reported)

- HW-04: `feedHazardLotNotice` calls `feedHazardTrigger` with `uniqueNoticeId` from `advanceHerdForTick` (stage 6).
- HW-05: species cull weights, `vaccineEfficacy` re-export and `advanceHerdWorkNight` from `createLaborSystem` are live (stages 3 and 5).
- HWD-05: completed sessions are pruned by `pruneCompletedHerdSessions` (stage 2).
