# Stage 9: Foreman duties and engine interactions

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Water rounds | `land-water` operations via `assign_task`/`delegateWorkOrder` | source-verified | allowed chore kinds reach water state |
| Feeding/forage chores | `FOREMAN_TASK_ALLOWLIST` entries (`delegation.ts:428-439`), livestock systems | source-verified | feeding_assist/forage_cut_check reach livestock |
| Parts/ditch chores | machinery/facility state via chore handlers | source-verified | parts_run/ditch_mowing/lane_culvert_check allowed |
| Records filing | `assign_task` (`tools/registry/labor.ts`) | source-verified | records_filing persists task record |
| Observation disclosure | `buildObservation` (`observe.ts:2714-2739`), `get_task_queue` | source-verified | owner/crew readiness, review backlog, blocked work |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Chore and delegation tools registered once; allowlist gates chore kinds. |
| Reachable | Employed foreman with available hours and allowed kind. |
| Executed | Dispatcher → chore handler → engine mutation (water/livestock/machinery/records). |
| Effective | Allowed chores change real state; spray/harvest blocked with a specific code. |
| Observable/recoverable | `get_task_queue`/`get_delegation_status` publish blocked work and enabling tools. |
| Settled/durable | Chore hours and task state persist via `task-assignments.ts`/Night. |
| Repeatable/economical | Deterministic chore handling; no run executed. |

## Stage-specific trace

`FOREMAN_TASK_ALLOWLIST` (`delegation.ts:428-439`) names the exact chores the prompt lists. `assign_task` enforces it at the tool layer (`tools/registry/labor.ts:1163`), while `foremanCanAssignOrder` blocks spray/harvest at delegation (`delegation.ts:622`) and scheduling (`scheduler/index.ts:308`) — FOR-02 attribution drift. `buildObservation` publishes a `reviewBacklog` with unreviewed critical task ids (`observe.ts:2709-2713`), so an agent can see why a delegated review is pending.

## Stage findings and fixes

FOR-02 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a foreman completes `water_round` and the field water state updates.
- Negative: delegating `spray` to a foreman returns `FOREMAN_NOT_AUTHORISED` with no state change.
- Probe status: **not run**.
