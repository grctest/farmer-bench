# Stage 7 — Daily management chores (broiler)

Intent: feed/water checks, bedding refresh, mortality pickup and vet response are scheduled and claim-once.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Care tasks | source-verified | `care.ts#CARE_TASK_SPECS:54`, `careTaskClaimedThisTick:350+`, `careStatus:274-312`. |
| Routines | source-verified | `routine-husbandry.ts#ROUTINE_PROCEDURES:35` consumed by `registry-livestock-husbandry.ts:1524`. |
| Capacity binding | source-verified | `workforce.ts:254,415,497,880-910` binds workers by `CARE_TASK_SPECS[task].hours`. |
| Tick caller | source-verified | `livestock-tick.ts:514-520` health penalty from care ledger. |

## Works / gaps
Chore mechanics are live; no dedicated "mortality pickup" routine id was confirmed. Dispatcher reachability not re-probed.

## Fix / regression
Add `mortality_pickup` to routines or map it to the existing care task; expose due chores in observation. +: daily care clears penalties; −: duplicate claim rejected.
