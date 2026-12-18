# Stage 2 - Best and worst assignment and working conditions

Verdict: **Partial** (owner work is real and unpriced; the 12 h cap and the 1.5x band are only partly real, and "best vs worst assignment" is not modelled as a priced trade-off).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| The `owner_operator` band is catalog data: 12 h/day, 1.5x overtime | source-verified | `src/farmbench/catalog/data/labour/labour.json` (`"owner_operator": {"max_hours_per_day": 12, "overtime_multiplier": 1.5}`), loaded as `labor.ts#OWNER_OPERATOR_BANDS` (522-525) | Holds as data. |
| The band "pays 1.5x above its hourly rate" for the owner | source-verified | The owner has no hourly rate and no wage posting (`labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` 513); the 1.5x is consumed by `labor-system.ts#dailyLaborCycle` (164-196) for *hired* workers and by `scheduler/index.ts#availableOperatorIds` as a Night hour gate | Does **not** hold for the owner: the multiplier prices nothing owner-side. |
| Owner hours are capped at 12 h/day | source-verified | Enforced at `tools/registry-work-order-activation.ts` (302-315 `OWNER_HOURS_EXCEEDED`), `tools/registry/perennial-blocks.ts` (48-58), `tools/registry/manure-storage.ts` (82-92). Not enforced by `scheduler/index.ts#availableOperatorIds` in morning/afternoon/evening (1984-1994: `ownerHasRoom` returns true when `!overtime`). Night allows `ownerHoursCap * ownerOvertimeMultiplier` = 18 h (1989-1993). `wellbeing-system.ts#advanceOwnerWellbeing` accepts up to 24 h | Partial (see OWN-03, OWN-06). |
| A zero-hired-worker farm exposes meaningful owner work | source-verified | `scheduler/index.ts#availableOperatorIds` always offers `W-owner` when rested; many handlers default to `W-owner` (`registry/machinery-logistics.ts` 217/453, `registry/machinery-repair.ts` 200-208, `tools/livestock/registry-livestock.ts` 1429) | Holds. |
| The owner gets the certification exemption while still being a qualified operator | source-verified | `scheduler/index.ts#operatorQualifiedForOperation` (282-298): owner returns true for all non-haul operations without certs; the CDL gate still runs for `haul`/`transport_machine` with `certifications: []` and `FARM_CDL_EXEMPT_MILES` | Holds. |
| `workerSkillFactor` reflects the owner | source-verified | `workforce.ts#workerSkillFactor` (1190-1208): `workerById` misses the owner -> returns `1` | Does not hold: neutral, no fatigue/performance effect (OWN-08). |
| `updateWorkerDay` still accrues owner fatigue | source-verified | `labor-system.ts` calls `updateWorkerDay` only after the owner early-return branch (695-708); `labor.ts#recordOperatorHoursWorked` skips `W-owner` (602). Owner fatigue comes from `wellbeing-system.ts#advanceOwnerWellbeing` | Does not hold; this is a doc/expectation mismatch (OWN-15). |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `get_owner_status`, `get_action_capacity` (`registry/scheduler.ts` 287), `get_worker_exposure` (`registry/labor.ts` 2121) | Publish owner hours/status | Exposed |
| Availability predicate | `operatorQualifiedForOperation` owner branch | fatigue >= 90 refuses; no daily-cap check | Partial |
| Handler | `registry-work-order-activation.ts` activation | 12 h projection gate for explicit activation | Executed |
| Engine mutation | `scheduler/index.ts#runScheduler` binds owner, dispatches field hours, `slipForOperator` (210-236) applies wellbeing slip | Owner is a real operator | Executed |
| Scheduler/Night caller | `labor-system.ts#advanceOwnerWellbeingTick` adds `HOURS_PER_ORDER_PHASE_TICK = 2` per held order per interactive phase (`labor.ts` 528) | Proxy, not dispatched hours | Executed (wrong units) |
| Persisted state/invariants | `wellbeing.fatigue/sleepDebt/stress/consecutiveWorkDays/workedHoursToday` bounded by `invariants-extra.ts` 2868-2888 | Durable | Holds |
| Observation | `observe.ts` 4650-4663 owner block; `wellbeing-system.ts#ownerStatusPayload` | Publishes workload band, slip rate, hours | Observable |
| Ledger/NAV | no owner posting; `owner_equity` is capital | Zero cost | Unpriced |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-03 (High): the 12 h cap does not govern automatic dispatch in interactive phases and the Night band admits 18 h.
- OWN-04 (High): direct owner chores charge nothing.
- OWN-08 (Medium): owner skill factor is neutral.
- OWN-13 (Low): the overtime band is a scheduling gate only; no readout of remaining band, no ledger effect.

## Notes

Source-verified worst case: because the owner's wellbeing hours accrue as at most 2 h per held order per interactive phase (and the owner can hold one order at a time), a full day of order work contributes at most 6 h to the fatigue model, so the fatigue gate (90) is nearly unreachable from field work alone while tools can add hours on top. The engine has no notion of "high-judgment supervision" as an owner assignment distinct from repetitive field work: supervision via `verify_task`/`delegate_work_order` is not charged any hours at all.
