# Stage 10 - Capacity and gate rejection

Verdict: **Partial** (fatigue and availability gates are real; the daily-hour gate is partial and the capacity readout can overstate free slots).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| The owner's daily work-hour limit does not silently overbook work | source-verified | Activation refuses at >12 h (`registry-work-order-activation.ts` 302-315); day-phase auto-dispatch has no owner cap (`scheduler/index.ts` 1984-1994); Night band 18 h; proxy hours undercount real dispatch (Stage 4) | Does **not** hold: overbooking is possible (OWN-03). |
| Fatigue gates prevent work at exhaustion | source-verified | `operatorQualifiedForOperation` owner branch (283) fatigue >= 90 -> false; dispatch pauses active owner order at (853-869); activation refuses `OPERATOR_EXHAUSTED` at wellbeing score < 30 or fatigue >= 90 (285-301) | Holds. |
| Unavailable hired workers cannot take assignments | source-verified | `availableOperatorIds` filters `workerAvailable` (2001-2007); `operatorQualifiedForOperation` (309-317); `assign_task` (1182-1195); `delegate_work_order` (852-858); milking ready list (1370-1378) | Holds. |
| An exhausted owner still occupies a crew slot in the readout | source-verified | `capacity.ts#crewSlotsAfterReserves` (751-759) returns `slots = effectiveCrew` when `crewHours > 0`; `crew = 1 + employed` (389); the owner is filtered out of dispatch only later (OWN-11). | Readout overstates by one. |
| Queued work keeps a safe retry/reassignment path | source-verified | `CAPACITY_SHORTFALL` notice names `hire_contractor` (1393-1400); paused orders carry `resumeConditions` and auto-cancel at 21 days (`carry-over.ts`); activation capacity pressure returns `OK` with `queuedReason` and `enablingTool: end_phase` (1046-1061) | Holds. |
| Rejection codes are specific and non-destructive | source-verified | `OWNER_HOURS_EXCEEDED`, `OPERATOR_EXHAUSTED`, `OPERATOR_BUSY`, `MACHINE_BUSY`, `DAILY_HOURS_EXCEEDED`, `HEADCOUNT_EXCEEDED`, `SPAN_EXCEEDED`, `WORKER_ID_RESERVED` | Holds (though some are unreachable, OWN-09). |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `activate_work_order`, `get_action_capacity`, `delegate_work_order`, `assign_task` | Validate and queue | Exposed |
| Availability predicate | `operatorQualifiedForOperation`, `availableOperatorIds`, `workerAvailable`, `workerWithinDailyShiftCap`, `ownerHoursAfterBinding` | Several authorities | Partial |
| Handler | activation owner cap (302-315); `OPERATOR_BUSY` (1036-1038); capacity queue (1042-1062) | Specific codes | Executed |
| Engine mutation | order status `queued/active/paused`, operator bindings | Recoverable | Executed |
| Scheduler/Night caller | dispatch loop, resume loop, breakdown recovery (1868-1969) | Real | Executed |
| Persisted state/invariants | bound operator/machine uniqueness (`invariants.ts` hub), pause stamps | Durable | Holds |
| Observation | `get_action_capacity` (ownerHours, crew, schedulableCrew), work-order alerts, `CAPACITY_SHORTFALL` | Mostly complete | Observable |
| Ledger/NAV | fuel/wear costs post on progress; owner labour 0 | Owner unpriced | Settled |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-03 (High): no owner 12 h cap on auto-dispatch in day phases; 18 h at Night.
- OWN-10 (Medium): `ownerHoursAfterBinding` adds 1 after counting all operator-holding orders, so resuming a `paused_operator` order projects 2 h too many and can wrongly refuse `OWNER_HOURS_EXCEEDED`.
- OWN-11 (Medium): an exhausted owner still counts in `schedulableCrew`/`crew`, so `get_action_capacity` can claim a slot dispatch cannot use.

## Positive/negative gate sketch (proposed, not run)

- Positive: owner at fatigue 95, no hands, one queued order -> `OPERATOR_EXHAUSTED` on the owner, order stays queued; `schedulableCrew` should read 0 (currently 1).
- Negative: owner at fatigue 20, 6 h used -> a 2 h order binds and hours advance once.
