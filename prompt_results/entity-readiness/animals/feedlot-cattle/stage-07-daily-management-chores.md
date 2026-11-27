# Stage 7 — Daily management chores (feedlot)

Intent: feed/water, pen cleaning, health observation and vet response are scheduled and claim-once.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Care/routines | source-verified | `care.ts#CARE_TASK_SPECS:54`, `careTaskClaimedThisTick:350+`; `routine-husbandry.ts#ROUTINE_PROCEDURES:35` via `registry-livestock-husbandry.ts:1524`. |
| Capacity | source-verified | `workforce.ts:254,415,497,880-910` binds workers by task hours. |
| Tick caller | source-verified | `livestock-tick.ts:514-520` care/Bedding penalties. |

## Works / gaps
Chores live; no dedicated `pen_cleaning` routine id confirmed. Dispatcher not probed.

## Fix / regression
Add pen-cleaning routine and expose due chores. +: clean pen no penalty; −: skipped feed/water → health penalty, duplicate claim rejected.
