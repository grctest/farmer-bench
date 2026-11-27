# Stage 5 — Selection

## Question

Trace `selectNextQueuedOrder`: does it pick by the same comparator, and does it account for the enterprise that submitted the order?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop`: `selectNextQueuedOrder` "chooses orders." The prompt's suspected seam is that strict priority ignores enterprise identity so late domains starve.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1235-1250` filters `status === 'queued'`, takes `sortWorkOrders(queued)[0]` as `head` (line 1241), narrows to the top-priority tier **and the head's enterprise** (1243-1248), then returns `longestWaitingQueued(topPriority, currentTick) ?? head` (1249). It uses the same comparator as the active sort, so the two stages agree.
- Enterprise identity *is* consulted: the `topPriority` filter uses `(order.enterpriseId ?? order.fieldId) === (head.enterpriseId ?? head.fieldId)` (1245-1247). `queueWaitTicks`/`longestWaitingQueued` (1197-1226) break ties by age within that enterprise.
- Probe `selectionSameTierPicks` for four same-priority orders across two enterprises returned `A1,B1,A2,B2` — the selection rotates between enterprises by age rather than locking onto whichever enterprise happened to be inserted first. So the "comparator ignores enterprise" suspicion is **not** borne out within a priority tier.
- `selectionStrictPriority` returned `firstTwoPicks:["HIGH1","HIGH2"]`, `lowSelectedWhileHighQueued:false` — selection never reaches the low tier while high-priority orders remain queued. This is expected for strict priority, but it is the gate through which starvation can occur (stage 7).

## What is broken or missing for an AI agent

- **Enterprise-aware selection is only meaningful when orders carry distinct enterprise ids, which the tool surface cannot create** (stages 1-3). The probe had to synthesize `enterpriseId:"ENT_A"/"ENT_B"` on raw `WorkOrderState`s; the live agent gets `"F-001"` on every order.
- **No cross-tier aging in selection.** `selectNextQueuedOrder` always starts from `sortWorkOrders(queued)[0]`, whose first key is `priority`. There is no term that lets a long-waiting low-priority order outrank a newer high-priority one. The only aging mechanic is the night `OVERDUE_BUMP_CAP` priority bump in `index.ts:1058-1089`, which requires `dueDay !== null` (`isOverdue`, work-orders.ts:1140-1149) — and the tool surface cannot set `dueDay` (stage 1).
- `lowNoDueNeverBumps` probe records the mechanism: an undated low-priority order stays at `priority:0` forever; `isOverdue` returns false because `dueDay === null`.

## Fix

1. Once enterprise/priority/due-day are settable at creation (stage 1 fix), add a probe asserting that two tool-created enterprise orders at equal priority alternate under `selectNextQueuedOrder`.
2. Add a bounded cross-tier wait-age rule: e.g. in `selectNextQueuedOrder`, escalate any queued order whose `queueWaitTicks` exceeds a published threshold by a capped amount, mirroring the `OVERDUE_BUMP_CAP` discipline; document it in `lat.md/scheduler.md#Scheduling loop`.
3. Expose `queueWaitTicks` through `get_action_capacity`'s `pausedOrders`-style read for queued orders so the agent can observe starvation forming, not just the final `priority`.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1235-1250,1243-1249`, `#queueWaitTicks:1197-1205`, `#longestWaitingQueued:1208-1226`, `#isOverdue:1140-1149`; `src/farmbench/engine/scheduler/index.ts#runScheduler:516-517`, night bump `:1058-1089`; `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP:36`; probe `probe-units.ts` fields `selectionSameTierPicks`, `selectionStrictPriority`, `lowNoDueNeverBumps`, `fairnessHelpers`.
