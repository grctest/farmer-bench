# Stage 9 — Foreman duties and engine interactions

Scope: verify allowlisted chores reach real engines and observation discloses why spray/harvest cannot be delegated to a foreman. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Water rounds | `water_round`/`water_rounds` via chore handlers | source-verified | land-water state updated |
| Feeding/forage | allowlist entries (`delegation.ts:428-438`), livestock systems | source-verified | feeding_assist/forage_cut_check allowed |
| Parts/ditch | machinery/facility chore handlers | source-verified | parts_run/ditch_mowing/lane_culvert_check allowed |
| Records | `assign_task` (`tools/registry/labor.ts`) | source-verified | records_filing persists a task |
| Observation disclosure | `buildObservation`, `get_task_queue` | source-verified | review backlog and blocked work visible |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | chore and delegation tools |
| Registration / availability | labor/delegation registries; allowlist gates kinds |
| Handler | dispatcher → chore handler → engine mutation |
| Engine mutation | water/livestock/machinery/records state changes |
| Scheduler/Night caller | task-assignment Night advance |
| Persisted state / invariants | chore hours and task state persist |
| Observation / alert | blocked spray/harvest named with enabling tool |
| Ledger/NAV settlement | chore hours feed Night wage settlement |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-02 (Low, attribution drift). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: foreman completes `water_round` and water state updates.
- Negative: delegating `spray` to a foreman returns `FOREMAN_NOT_AUTHORISED` with no state change.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FOR-02`. No runtime provider or full suite was run.
