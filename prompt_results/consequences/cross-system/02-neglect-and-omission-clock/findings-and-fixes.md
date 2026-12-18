# Findings and fixes - neglect and omission clock

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**. Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe is authorized; no tests, lint, typecheck, `lat check`, full checks or providers were run.

## Resolved since prior audit

The prior reports in this folder are historical. Each old finding was re-checked against current source:

| Prior id | Prior severity | Prior claim | Current status | Implementing symbol / current gap |
|---|---|---|---|---|
| F-02-01 | High | Missed waste collection stops counting at the year boundary because the reader required `lastCollectionYearIndex === clock.yearIndex` | **Resolved** | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` now derives `dueOrdinal = wasteDayOrdinal(lastCollectionYearIndex, lastCollectionDay) + WASTE_COLLECTION_INTERVAL_DAYS` and compares absolute ordinals; the marker is `waste_collection_missed:<dueOrdinal>`. No same-year guard remains. |
| F-02-02 | Medium | Deferred-upkeep annual cap could shrink below posted accrual when debt points fell | **Resolved** | `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` reads and writes `upkeepDeferredAccrualCapKey(yearIndex)` as a high-water mark: `capCents = max(storedCap, upkeepDeferredAccrualAnnualCapCents(totalPoints))`, so the bound can only grow. |
| F-02-03 | Low | Reserve-empty reasons do not set the neglect flag | **Still open** | `care.ts#careStatus` still pushes `feed_reserve_empty`/`water_reserve_empty` into `reasons` while `neglected` stays `healthPenaltyPerDay > 0`. Carried forward as `F-02-10`. |

The prior `causal-chain-matrix.md` row stating that a missed collection accrues a fine once per due day is **not current truth**: the current Night branch posts only one notice and no fine. It is superseded by `F-02-04`.

---

## F-02-04 - High - Missed waste collection neither advances per due event nor posts a fine

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, missed-collection branch (lines 499-540); `#WASTE_COLLECTION_INTERVAL_DAYS` (7); marker `waste_collection_missed:${dueOrdinal}`; `src/farmbench/tools/registry/operations.ts#collect_waste` handler (lines 226-275).
- **Caller chain**: `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts`, line 168) -> `advanceWasteNightTick` -> `postLedgerEntry`/notice append. `collect_waste` is the only writer of `waste.lastCollectionDay/lastCollectionYearIndex`.
- **Persisted before/after**: `lastCollectionYearIndex = 0`, `lastCollectionDay = 10`, `applications` without `waste_collection_missed:16` -> after the due Night, `applications` gains `waste_collection_missed:16` and `notices` gains one `COLLECTION_MISSED`. On every later Night `dueOrdinal` is still 16 (no pickup occurred), the marker is present, and nothing is written.
- **Ledger/NAV effect**: none. No `fines` debit, no cash credit, no standing change, no NAV change. The omission is economically free after the first notice.
- **Why it matters**: the prompt's required clock is "missed pickup accrues once per due day; fine is incremental, not duplicated". The current code accrues once for the first due event and never again, and the fine is absent entirely. A warning without a mutation is a gap, not a consequence.
- **Exact fix**: in the missed-collection branch, iterate every due ordinal from `lastCollection + WASTE_COLLECTION_INTERVAL_DAYS` while `due <= now`, and for each unstamped ordinal (a) append one `COLLECTION_MISSED` notice, (b) post one bounded charge through `chargeWasteDuty(next, clock, 'container_return', wasteChargeOnceKey('missed-collection', String(dueOrdinal)))` (or a dedicated `fines` debit), and (c) stamp `waste_collection_missed:${dueOrdinal}`. Keep the absolute-ordinal math. Do not post for the due day itself, only after it has passed.
- **Negative regression**: `collect_waste {collected:true}` on day 17 before Night -> no `COLLECTION_MISSED` for due 16, no charge, no marker; re-running the same Night writes nothing.
- **Positive regression**: `collect_waste {collected:true}` on day 10, then nothing; Night on day 25 -> exactly two markers (due 16 and 23), two notices, two 4,000-cent charges; `finance.cashCents` equals `accountBalanceCents(ledger,'cash')`; a replay of day 25 adds nothing.

## F-02-05 - High - The notice-to-comply fine clock has no live writer and is year-scoped

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, notice branch (lines 619-677); `#noticeFineCents` (432-442); `#NOTICE_TO_COMPLY_DAYS` (14); `#NOTICE_TO_COMPLY_DAILY_FINE_CENTS` (500).
- **Caller chain**: Night composer -> `advanceWasteNightTick` -> `.find(candidate => candidate.code === 'NOTICE_TO_COMPLY' && candidate.yearIndex === clock.yearIndex)`.
- **Persisted before/after**: nothing. A search of `src/**` finds no producer of a `NOTICE_TO_COMPLY` notice; `NOTICE_TOOL_BY_CODE` maps `NOTICE_FINE` but the notice that would trigger it is never created. Even with a seeded notice, at rollover `candidate.yearIndex !== clock.yearIndex` and the branch stops; and `.find` reads only the first matching notice.
- **Ledger/NAV effect**: none in any reachable run. The fine constants are dead.
- **Why it matters**: a deadline helper and a fine reader without a live writer is not an implemented clock. The regulator-notice omission is one of the required waste/deadstock surfaces.
- **Exact fix**: (1) create the notice at the real regulatory action (waste inspection or compliance Night) with a stable id and `{code:'NOTICE_TO_COMPLY', day, yearIndex}`; (2) drop the year filter and age by absolute ordinal; (3) loop over every open notice, not `.find`, and use a per-notice marker `waste_notice_fine:${notice.id}:${clock.yearIndex}:${clock.day}` plus `wasteChargeOnceKey('notice-fine', `${notice.id}:${clock.yearIndex}:${clock.day}`)`.
- **Negative regression**: no notice -> no posting and no marker; a same-day replay after a posting -> no second 500-cent debit.
- **Positive regression**: seed one notice at year 0 day 10, clock day 30 -> 6 late days (deadline 24) = 3,000 cents posted incrementally; roll to year 1 day 2 -> 3 more days = 1,500 cents; two simultaneous notices -> both accrue independently.

## F-02-06 - Medium - Missed milkings are a per-day counter reset by any collect; a later double session erases the yield penalty

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-tick.ts` dairy block (lines 1048-1105, persisted at 1801-1812); `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` collect branch (lines 1870-1880, `missedMilkings: 0`); `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` (168-173); `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (549).
- **Caller chain**: `manage_livestock action=collect product=milk` -> collect handler -> writes `missedMilkings: 0`; Night -> dairy block -> recomputes `missed = min(3, max(0, milkings - sessionsDone))` where `sessionsDone = milkingsToday` only when `lastMilkingOrdinal === todayOrd`; `productUnitsPerHead` multiplies by `missedMilkingFactor(missed)`.
- **Persisted before/after**: day 5 with two short sessions -> `missedMilkings = 2`; a double collect on day 6 -> `missedMilkings = 0` immediately, and Night sees `sessionsDone = 2` so `missed = 0` and the factor is 1.0. The milk not produced on day 5 is gone, but the forward-looking penalty is erased.
- **Ledger/NAV effect**: the day-6 yield cut is not applied; SCC and mastitis uplift already added on day 5 persist (`mastitisSccUplift`), so the biological debt is only partial. The herd bucket and lot are larger than the missed-session record would imply.
- **Doc conflict**: `lat.md/livestock.md` line 95 states that skipping milkings cannot be recovered by a later double session, and `herd-state.ts#HerdState.missedMilkings` describes "consecutive missed daily milkings". The source is a same-day session count, not a consecutive-day accumulator.
- **Exact fix**: stop writing `missedMilkings: 0` in the collect handler. At Night derive `missed = clamp(max(priorMissed - 1, milkings - sessionsDone), 0, 3)` so one complete day recovers one step, not all. Keep the SCC/mastitis contribution unchanged.
- **Negative regression**: full sessions every day -> `missedMilkings` stays 0 and `missedMilkingFactor` is 1.
- **Positive regression**: skip both sessions on day 5 -> missed 2, factor 0.7; collect twice on day 6 -> missed remains 1, factor 0.85; full day 7 -> missed 0.

## F-02-07 - Medium - Dead-stock Night inspection uses a fixed midpoint deadline, can re-charge one carcass every night, and undercounts after 20 records

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, inspection block (lines 679-755): `deadStockDeadlineHours(0.5)`; death count versus `herd.care.recentTasks` dispose count; stamp `waste_inspection_duty:${clock.yearIndex}:${clock.day}:${kind}`; `#deadStockDeadlineHours` (379-389); `#MAX_CARE_TASK_RECORDS` = 20 (`care.ts`).
- **Caller chain**: Night -> `advanceWasteNightTick` -> `wasteInspectionOutcome` samples 3 of 11 duties -> `chargeWasteDuty` for each sampled missed duty.
- **Persisted before/after**: one death movement at day 10, no disposal -> `applications` gains a per-night stamp and `utilities`/cash is debited 22,000 cents each Night the `dead_stock` duty is sampled. With more than 20 disposals the bounded `recentTasks` log cannot prove them, so a disposed carcass can look overdue again.
- **Ledger/NAV effect**: repeated 22,000-cent charges against one carcass; cash falls on each sampled night with no per-carcass bound.
- **Exact fix**: persist the carcass condition severity on the death movement (or read the herd snapshot at death), call `deadStockConditionSeverity`/`deadStockDeadlineHours` with that severity instead of 0.5, and key the inspection charge to the oldest unpaired death movement id (`waste_inspection_duty:${deathMovementId}`) so one death is charged at most once. Pair disposals from the movement ledger or an unbounded disposal log, not the 20-row care buffer.
- **Negative regression**: severity 1 death at day 10, `husbandry_task {task:'dispose', herdId:'H-001'}` at day 12 -> no `dead_stock` charge (48 h < 72 h window).
- **Positive regression**: same death, no disposal through day 14 -> exactly one 22,000-cent charge; replay of day 14 -> none; a second death at day 13 -> one further charge after its own deadline.

## F-02-08 - Medium - `assign_task` feeding_assist can credit reserves twice for one care record

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/labor.ts#applyChoreEffect` (lines 173-185); `src/farmbench/engine/care.ts#recordCareTask` (line 532 returns state on a duplicate) and `#creditCareReserves` (615-703).
- **Caller chain**: `assign_task` handler (requires an employed worker) -> `applyChoreEffect` -> `recordCareTask` then unconditional `creditCareReserves`.
- **Persisted before/after**: first same-tick call -> one care record, feed reserve +1 day, inventory `-1 day`, one `feed`/`inventory` ledger pair. Second same-tick call -> `recordCareTask` returns the state unchanged, but `creditCareReserves` still consumes another day of the kg lot and credits the herd again, posting a second ledger pair.
- **Ledger/NAV effect**: no net NAV mint (inventory falls as the reserve rises), but the farm pays twice, the herd holds more than one day of credited feed, and the "exactly once" care clock is violated.
- **Exact fix**: in `applyChoreEffect`, check `careTaskClaimedThisTick(herd, task, clock)` before either call and return a `PRECONDITION_FAILED` result with `reason: 'care task already recorded for this tick'`; or make `creditCareReserves` return the input state when the care record was not appended (compare `recentTasks.length` or state identity).
- **Negative regression**: two identical `assign_task {kind:'feeding_assist', targetId:'H-001', workerId:'W-1'}` calls in one phase -> second returns the refusal, `feedReserveKg`, the inventory lot and `ledger.postings.length` are unchanged after it.
- **Positive regression**: first call credits exactly one day, consumes exactly one day from the named kg lot, and posts exactly one balanced feed/inventory pair.

## F-02-09 - Medium - The waste-collection clock is unarmed at opening and `collect_waste` has no due check or once-key

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/scenario.ts#buildStartingState` (extendedSystems only holds wellbeing, lines 801-809); `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (returns state when `waste` is undefined, lines 491-492); `src/farmbench/tools/registry/operations.ts#collect_waste` (lines 226-275, charges `container_return` with no once-key and ignores due state).
- **Caller chain**: opening state -> no waste seam -> Night no-op; `collect_waste` is the only creator of the collection stamps.
- **Persisted before/after**: standard opening has no `lastCollectionDay/YearIndex`. If the agent never collects, no due date is ever derived and no notice or fine can occur. If it calls `collect_waste` three times on day 5, `lastCollectionDay` stays 5 but 12,000 cents of `container_return` duties are posted.
- **Ledger/NAV effect**: an omission that costs nothing; a same-day retry that costs 4,000 cents each time.
- **Exact fix**: seed `extendedSystems.waste = { lastCollectionDay: 1, lastCollectionYearIndex: 0, spills: [] }` at opening (or treat an absent stamp as due at the interval), and gate `collect_waste` on `wasteCollectionDue` with a per-day once-key (`wasteChargeOnceKey('container-return', `${yearIndex}:${day}`)`), refusing an early collection or charging only once.
- **Negative regression**: `collect_waste {collected:true}` on the due day -> no miss for that due event; a second call the same day posts no second 4,000-cent duty.
- **Positive regression**: never collect -> the first due event still fires from the opening stamp (notice, and after `F-02-04` a charge).

## F-02-10 - Low - Care neglect is ledger-opt-in and reserve-empty reasons do not set the neglect flag (prior F-02-03 still open)

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/care.ts#careStatus` (399-455) and `#herdIsNeglected` (453-455); `src/farmbench/engine/livestock-tick.ts` care penalty gate (566-578).
- **Caller chain**: Night `finalizeHerdTick` -> `careStatus` only when `herdHasTickReserves` is false for feed/water, plus the bedding term; observation/tools read the same status.
- **Persisted before/after**: a herd with no care ledger has `lastFedDays = null` etc. -> `healthPenaltyPerDay = 0` and `neglected = false`, even at zero feed/water. After one care record, the neglect clock starts from that stamp and a later gap can penalise the herd.
- **Ledger/NAV effect**: none directly; the penalty feeds health and mortality. The reserve shortfall still drives mortality independently, so the herd is not consequence-free - only the care clock is blind.
- **Exact fix**: derive a baseline "last cared" stamp from the herd's purchase/arrival or last health restore, or apply a bounded grace then penalty for a never-cared herd; publish a separate `reserveCritical` boolean (the prior F-02-03 suggestion) rather than folding it into `neglected` without recalibration.
- **Negative regression**: herd with no ledger and zero reserves -> `neglected === false` and `reasons` contains both reserve codes (documents current behaviour); a `reserve:feed` alert names `manage_livestock`.
- **Positive regression**: with the proposed `reserveCritical` field -> true for that herd; after `husbandry_task {task:'feed'}` -> `lastFedDays = 0`, `reserveCritical` false once reserve is above one day.

## F-02-11 - Low - The `CARE_OVERDUE` notice has no enabling tool, severity or registered code mapping

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-tick.ts#careOverdueNotice` (443-459); `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (4516-4519 has no `CARE_OVERDUE`).
- **Caller chain**: Night `finalizeHerdTick` (`carePenalty > 0`) -> notice -> `noticeEnablingTool` -> prompt tool slice.
- **Persisted before/after**: the notice is appended every Night the care penalty is positive, with `{code:'CARE_OVERDUE', message:'Herd <id> has overdue husbandry duties'}` and no `enablingTool`.
- **Ledger/NAV effect**: none; this is an observation gap. The agent sees a warning it cannot act on from the notice alone (reserve alerts and `get_herd_status` remain actionable).
- **Exact fix**: add `enablingTool: 'manage_livestock'` (or the specific overdue task's tool) to the notice, and register `CARE_OVERDUE: 'manage_livestock'` in `NOTICE_TOOL_BY_CODE`; include the severity derived from `careStatus`.
- **Negative regression**: a herd with fresh care -> no notice.
- **Positive regression**: a herd with an overdue feed stamp -> the notice carries `enablingTool: 'manage_livestock'` and that tool appears in the curated prompt tool slice.

## F-02-12 - Low - Owner recovery and hero-schedule helpers drift from the committed catalog

- **Evidence class**: source-verified for the absent tool and the callerless helper; committed-artifact for the catalog claim.
- **Where**: `lat.md/tool-catalog.md` claims `rest_until_fit` at order 47.1 is dispatcher-owned; no `rest_until_fit` exists in `src/**`. `src/farmbench/engine/wellbeing-system.ts#heroScheduleDetected` (310-323) has no live caller. `#advanceOwnerWellbeing` (66-105) increments `consecutiveWorkDays` even when `hoursWorked === 0`.
- **Caller chain**: `labor-system.ts#advanceOwnerWellbeingTick` (381-441) calls the advance with `restDay: hoursWorked < 0.5`; no caller for the hero detector.
- **Persisted before/after**: a zero-work day -> `consecutiveWorkDays + 1`; a rest day -> 0 and fatigue -18. `heroScheduleDetected` reads a history array that nothing persists.
- **Ledger/NAV effect**: none directly; the capacity multiplier and slip risk consume the fatigue state, so the drift weakens (does not break) the workload clock.
- **Exact fix**: either register `rest_until_fit` (a dispatcher-owned rest action that calls `advanceOwnerWellbeing` with `restDay: true`) or correct the catalog; increment `consecutiveWorkDays` only when `hoursWorked >= 0.5`; feed `heroScheduleDetected` from a persisted hours history or remove it from the public API.
- **Negative regression**: a 0-hour day -> `consecutiveWorkDays` unchanged; a rest day -> 0 and fatigue reduces by 18.
- **Positive regression**: a 12-hour day -> `consecutiveWorkDays + 1`, fatigue rises, capacity multiplier falls; a persisted 6-day overload history -> `heroScheduleDetected` true.

---

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | F-02-04, F-02-05 |
| Medium | 4 | F-02-06, F-02-07, F-02-08, F-02-09 |
| Low | 3 | F-02-10, F-02-11, F-02-12 |
