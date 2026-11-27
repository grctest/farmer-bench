# Stage 7 — Daily management chores (layer)

Intent: daily feed/water, egg collection, bedding refresh and vet response are scheduled, binding capacity and resisting double-claim.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Care task specs | source-verified | `care.ts#CARE_TASK_SPECS:54`; `careTaskClaimedThisTick:350+` prevents duplicate claims; `careStatus:274-312` derives neglect and health penalty. |
| Routine procedures | source-verified | `routine-husbandry.ts#ROUTINE_PROCEDURES:35`, consumed by `registry-livestock-husbandry.ts:1524` (cost per head) and `routine-husbandry.ts:99,209`. |
| Worker/contractor binding | source-verified | `workforce.ts:254,415,497,880-910` uses `CARE_TASK_SPECS[task].hours` to bind qualified workers. |
| Scheduler/Night caller | source-verified | `livestock-tick.ts:514-520` applies bedding/care penalties at tick; `labor-system.ts` runs hatchery/layer night work. |

## Works
Chores are ledger-backed, capacity-bound and produce health/output consequences; a blocked chore leaves a recoverable `careStatus` state.

## Broken / missing
Layer-specific routine ids exist only in the generic table; no dedicated "egg collection" routine id was found in `ROUTINE_PROCEDURES` (egg lots come from `manage_livestock action:collect`, stage 8). Treat as a naming/observability gap (Medium) rather than a missing mechanic.

## Fix
Add an `egg_collection` routine/procedure entry or map `collect product=eggs` into the care ledger so it is claim-once and observable.

**Regression:** positive daily feed/water/bedding refresh → no penalty; negative skip >7 days → `careStatus.healthPenaltyPerDay>0` and duplicate claim rejected.
