# Gate 05 — Persistent

**Gate result: Functional for the live clocks; the missed-collection marker persists but does not advance to new due events, and notice-to-comply has no state to persist.**

**Complete trace tuple:** public action/schema, availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement and source symbol are recorded for every surface in [Gate 01](gate-01-triggerable-and-reachable.md); this gate records the persistence-specific slice.

## Persistence and rollover assertions

All entries are `source-verified`; no 365-day dispatcher run was executed.

| Clock | Persisted field and boundary treatment | Day-365 / year-boundary assertion | Silent-reset check | Exact symbols |
|---|---|---|---|---|
| Herd care | `herd.care.last*YearIndex/Day` and `recentTasks`; `daysSince` uses `yearIndex*365 + day` | Day 365 year 0 to day 1 year 1 yields a one-day difference, not a reset; care ages and `clinicalSick` continue | No hard reset in phase advance or year rollover; no `care` deletion found | `care.ts:315-370,608-622`, `state/invariants-community.ts:234-278` |
| Reserves/mortality | `feedReserveKg/waterReserveL`, `conditionScore`, `healthPct`, `tickMortalityDebt` | Debt and condition are not cleared by `yearIndex` change; feed/water are consumed from stored reserves; condition stays within 1..5 | Outside `feedReserveKg` drawdown, no rollover code resets these values; the debt is clamped but carried | `livestock-reserves.ts#conditionDrift/#dailyMortality`, `livestock-tick-helpers.ts#settleMortality` |
| Milking | `missedMilkings`, `lastMilkingOrdinal`, `lactationDay`, `scc`, `mastitis`, `tankTempC`; `productUnits` | `missedMilkings` is not reset at year boundary; only calving resets lactation/SCC/missed and collect resets missed after a real session. `tankTempC` remains stored across the year line | Milk grade on an already-collected lot is stored on the lot and not regraded by the next herd tick; tank temperature remains until paid cool-down/cooldown | `livestock-tick.ts:1040-1098,1820-1830`, `dairy-operations.ts#milkGrade`, `observe-alerts.ts/observe-views.ts` |
| Harvest/order | `pausedDay/pausedYearIndex`, `dueDay/dueYearIndex`, `overdueBumps`, `fieldHistory`, coverage commits | `pausedDays(..., currentYearIndex)` and `overdueDays(...)` use absolute run days; day/year anchors allow crossing 365; `resumeWindowOpen` compares absolute days | Cancelled status is terminal; no rollover completion code; `fieldHistory` residue markers are carried | `scheduler/carry-over.ts#pausedDays/#overdueDays/#resumeWindowOpen`, `scheduler/index.ts:2375-2440` |
| Maintenance | `engineHours`, `lastServiceEngineHours`, `odometerKm`, `condition`, `calibrationDays`, `outOfService`, `readyTick` | `dayOrdinal` is used for calibration; service hour/odometer values are ordinary persisted numbers and are not rewound by year change | `repairMachine` leaves engineHours/odometer unchanged; only the paid service resets the stamp and odometer | `machinery.ts#machineHoursUntilService/#machineServiceOverdue/#repairMachine`, `calibration.ts#calibrationOverdue` |
| Waste/deadstock | `waste.lastCollectionYearIndex/Day`, `spills[].containedAt`, `programsState.applications`, `programsState.funds`, `livestock.movements[death]` | `wasteDayOrdinal` and `spillHoursElapsed` use absolute days; the spill posted key is not year-scoped; collection due is absolute | The `waste_collection_missed:<dueOrdinal>` marker survives rollover, but because `lastCollection` does not advance, the same due ordinal is never re-issued for later weeks | `waste-system.ts:123-145,168-182,283-350,487-600`; `state/invariants-waste.ts:8-55` |
| Owner workload | `fatigue`, `sleepDebt`, `stress`, `consecutiveWorkDays`, `workedHoursToday` | No year-index reset; rest is a bounded per-day reduction; consecutive days continue across day 365 | `advanceOwnerWellbeing` clamps but does not erase history; restarting work continues fatigue/debt | `wellbeing-system.ts:66-105`, `state/invariants-extra.ts:3171-3173` |
| Spill collections and violation keys | `wasteLiabilityPostedKey` without year scope; `wasteChargeOnceKey` coordinates; `programsState.applications` markers | A spill remainder across rollover is not lost or recharged; notice-to-comply (if present) is year-scoped by its notice year and only logged per night | Collection-miss marker avoids duplicates at same dueOrdinal, but this masks the absence of later accrual rather than proving progress | `waste-system.ts:283-317,556-620`, `ledger.ts#postLedgerEntry` |

## Boundary risks

1. `NOTICE_TO_COMPLY` has no live writer, so there is no persisted notice state to survive the boundary; the claim in the documentation is not demonstrated by current source.
2. `advanceWasteNightTick` derives `dueOrdinal` from `lastCollection`, which is frozen on omission. A 730-day run will repeat the same marker and not generate a second pickup due event; this is a persistence failure of the *progression*, not a reset of a persisted counter.
3. Care, mortality debt, missed milkings, order due-year anchors, machine hours and fatigue are all absolute/persisted and show no source-level rollover reset.
4. The spill liability cap (`50_000c/tick`) and the year-crossing cost marker are consistent with a durable partial posting; no duplicate-charge path was found in `postLedgerEntry` once-key handling.

**Positive/negative boundary assertion:** feed/water care ages, `missedMilkings`, `tankTempC`, machine hours/odometer, paused/overdue order dates and fatigue are not reset by year 365; only the documented paid/service/calving/rest transitions clear them. By contrast, the missed waste pickup does not progress at day 365 or 730 because its due event is anchored to an unchanged last pickup.

