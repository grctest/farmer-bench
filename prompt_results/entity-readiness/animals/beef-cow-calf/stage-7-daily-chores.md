# Stage 7 — Daily management chores (beef cow-calf)

Intent: feed/water/mineral/pasture moves and dehorn/castrate/tag routines are scheduled and claim-once.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Care tasks | source-verified | `care.ts#CARE_TASK_SPECS:54`, `careTaskClaimedThisTick:350+`. |
| Routines | source-verified | `routine-husbandry.ts#ROUTINE_PROCEDURES:35`, consumed at `registry-livestock-husbandry.ts:1524`; livestock tool schema lists `minerals`, `movement`, `reserves` actions (`tools/livestock/livestock.ts:90`). |
| Capacity binding | source-verified | `workforce.ts:254,415,497,880-910`. |
| Tick caller | source-verified | `livestock-tick.ts:514-520` care penalty. |

## Works / gaps
Chores wired; no explicit `dehorn`/`castrate`/`tag` routine ids confirmed in `ROUTINE_PROCEDURES` (Medium gap if the prompt requires them as distinct claim-once tasks).

## Fix / regression
Add cow-calf routine ids and expose due tasks. +: mineral feeder filled clears gap; −: skipped move leaves observable state.
