# 04 — Scheduling, capacity, fatigue and the 12-hour cap

**Stage verdict: partially functional.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| `fatigueCapacityMultiplier` changes scheduled capacity | `capacity.ts:113-133` computes it; `capacityResourcesForState` sets `fatigueMultiplier` (`:414`); `phaseCapacity` uses it for the owner's one crew slot (`:484-505`) | source-verified |
| `slipForOperator` feeds dispatch slip risk | `scheduler/index.ts:211-237`; called at dispatch (`:1123`) to shave productive hours | source-verified |
| Owner fatigue accrual | `advanceOwnerWellbeingTick` (`labor-system.ts:410-460`) adds `hoursByOperator.get(ORG_OWNER_ID)` only outside Night; Night calls `advanceOwnerWellbeing` (`wellbeing-system.ts:66-102`) | source-verified |
| Night recovery | `advanceOwnerWellbeing` rest day: fatigue −18, sleepDebt −25 (`wellbeing-system.ts:80-88`); hires use `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:371`) — separate formula | source-verified |
| 12 h/day cap | activation `ownerHoursAfterBinding > 12` → `OWNER_HOURS_EXCEEDED` (`registry-work-order-activation.ts:348-361`); per-tick owner hour accrual is 2 h per phase tick × 4 phases; no per-tick cap | source-verified |
| Overtime band | Night dispatch allows owner while `ownerHoursUsed + 2 <= 12 * 1.5` (`scheduler/index.ts:2007-2018`) | source-verified |
| Fatigue changes availability | `operatorQualifiedForOperation` owner branch rejects `fatigue >= 90` (`scheduler/index.ts:283`); activation also rejects `ownerWellbeingScore < 30` (`registry-work-order-activation.ts:341-345`); scheduler pauses an active owner order at fatigue ≥ 90 (`scheduler/index.ts:868-899`) | source-verified |
| Night pass persists owner state | `advanceOwnerWellbeingTick` at Night advances wellbeing, resets `workedHoursToday: 0`, emits `WELLBEING_STATUS` notice (`labor-system.ts:434-457`) | source-verified |
| `updateWorkerDay` accrues owner fatigue | **No** — owner is not a `WorkerState`; `updateWorkerDay` only applies to hires | source-verified (OWN-01) |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `get_action_capacity`, `get_owner_status`, `get_worker_exposure` | `registry/scheduler.ts:194`, `registry/observe.ts:1815`, `registry/labor.ts:2158` |
| Reachable | yes — owner binds via `activate_work_order` with `operatorId: 'W-owner'` | `registry-work-order-activation.ts` |
| Executed | yes — capacity multiplier, slip, fatigue all have live callers | `capacity.ts:484`, `scheduler/index.ts:1123`, `labor-system.ts:410` |
| Effective | partial — night owner hours dropped (F-02), split caps (F-05), no night-hours debit (F-03) | source-verified |
| Observable | partial — `owner.fatigue`, `ownerHoursUsed`, `ownerHoursBudget`, `ownerHoursCap`; `capacityMultiplier` not populated (F-01) | `observe.ts:6520` |
| Settled / durable | yes — wellbeing persisted, invariant-bound `0..100` / `workedHoursToday 0..24` | `invariants-extra.ts:3169-3189` |
| Repeatable | not re-probed | — |

## Gaps

- **F-02 (Medium):** Night owner work-order hours dropped (`advanceOwnerWellbeingTick`).
- **F-03 (Low):** `nightHours` input never supplied by a production caller.
- **F-04 (Medium):** shared operator daily-hours seam excludes `W-owner`.
- **F-05 (Medium):** split daily caps; 12 h cap not re-checked per tick.
- **F-07 (Low):** `operatorQualifiedForOperation` ignores `ownerWellbeingScore < 30`.
- **F-01 (Medium):** `capacityMultiplier` declared but not populated in observation.
