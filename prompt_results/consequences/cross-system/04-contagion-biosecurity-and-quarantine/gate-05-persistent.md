# Gate 05 - Persistent

**Verdict: Partial** (source-driven; no year-boundary run executed)

Episode start year/day, quarantine day, withdrawal ticks, milk hold and lot holds are stored on absolute coordinates that survive day 365. The defect is that the disease object persists *too* well (F-04-04); a second defect is that a lot-level egg hold is never written (F-04-06).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=treat`, `movement`, `standstill_status`; `quarantine_herd`; `manage_bees action=treat` |
| Registration and availability predicate | Livestock/apiary domain prerequisites; phase gates |
| Handler | `registry-livestock-husbandry.ts#manageLivestockHusbandry`; `registry-livestock-followups.ts#movementFollowup`; `registry-livestock-bees-actions.ts#manageBeesTreat` |
| Engine mutation | `recordTreatment` stores absolute `startedTick`; `withdrawalTicksRemaining` = `max(0, startedTick + withdrawalTicks - currentTick)`; `quarantineUntilDay` is an absolute ordinal; `milkHoldUntilTick` absolute; `honeyWithdrawalUntilTick` absolute; `HealthEpisodeState.startedYearIndex/startedDay` absolute |
| Scheduler/Night caller | `advanceHerdForTick`; `src/farmbench/engine/clock.ts#advanceClock` rolls day 365 into the next year without touching these fields |
| Persisted state | `HerdState.treatments`, `disease`, `quarantineUntilDay`, `milkHoldUntilTick`; `InventoryLotState.lotHoldUntilTick`; `FarmState.healthEpisodes`; apiary `honeyWithdrawalUntilTick` |
| Observation/alert | `get_food_safety_status` reports withdrawal countdowns and lot holds; `herdDecisionProjection` reports withdrawal ticks |
| Recovery action | Expiry by tick; vet; disposal |
| Buyer/disposal gate | `livestockSaleGate` / `saleGateForHerd`; `lotGradeHoldQuarantineBlock`; `apiarySaleBlocked` |
| Ledger/NAV settlement | No posting at rollover; holds are read from state each tick |
| Exact source symbol | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`; `src/farmbench/engine/food-safety.ts#lotHoldActive`; `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Evidence class | source-verified |

## Proof

- **Year arithmetic is absolute**: `state.clock.ticks` is the total tick count and `yearIndex*365 + day` is the absolute ordinal; `src/farmbench/core/calendar.ts#absoluteRunDay` is the shared conversion. A day-365 rollover does not reset any of the listed fields.
- **Invariants preserve them**: `src/farmbench/engine/state/invariants-livestock.ts` bounds `honeyWithdrawalUntilTick` and `milkHoldUntilTick` as non-negative safe integers; `src/farmbench/engine/state/invariants-foundation.ts#assertHealthEpisodeSeams` requires `startedYearIndex` non-negative and `startedDay` in 1..365, and validates an end pair only when present.
- **Persistence is provable across 730 days by arithmetic**: a treatment started at tick `T` with `W` ticks remains blocking while `state.clock.ticks < T + W`, regardless of year. No seasonal reset exists.
- **Over-persistence**: F-04-04 means `daysRemaining` never reaches 0 in persisted state; `quarantined: true` therefore survives every rollover. `startedYearIndex` on material episodes survives too, but the episode never ends (F-04-05).
- **Missing lot hold**: no egg-lot withdrawal stamp is written, so the only persistence is on the herd clock, which expires (F-04-06).

## Gate-specific regressions

- Positive: treat on day 360 with a 40-tick withdrawal -> on day 1 of the next year the sale gate still returns `WITHDRAWAL_BLOCKED` with the same treatment id.
- Negative: after `startedTick + withdrawalTicks`, the same treatment stops blocking and no second charge posts.
- Year-boundary: a reportable standstill ordered on day 350 must end at its calibrated day count, not persist into year 2; currently it persists forever (F-04-04).
