# Stage 3: Storage

## Verdict

**Partially functional.** Registration, nightly fill, application drawdown and overflow fines are live; overflow fine appears re-chargeable nightly without a once-only guard.

## Public surface and trace

- **Public tool / action:** manage_manure action=register|status|haul|sell|pile|turn|apply (M/A/E)
- **Exact schema / aliases:** kind in pit/lagoon/stockpile; facilityId/facility_id; capacityKg (finite, >=1); action/verb alias.
- **Registration & availability predicate:** manureStorageToolEntries (registry/manure-storage.ts:27), domain field_work, M/A/E, available pre-filing.
- **Handler:** register case (registry/manure-storage.ts:45-60); status/haul/pile/turn/apply cases in same entry.
- **Engine mutation:** registerManureFacility (engine/manure-storage.ts:291) charges priced registration and writes levelKg 0; advanceManureStorageNight (:444) fills from herd delta and draws applied records.
- **Scheduler / Night caller:** createFinanceSystem (engine/finance-system.ts:147) calls advanceManureStorageNight after settlementSweepsNight (:143).
- **Persisted state & invariants:** extendedSystems.manureStorage.facilities/windrows/hauls; extendedSystems.manureStorageLastHerdKg.
- **Observation / alert:** manureAlerts (:919), daysToFull, manureReconciliation (:355); NOTICE-MANURE-OVERFLOW at :472-486.
- **Ledger / NAV settlement:** pay() posts registration and overflow fine; ledger recomputes cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Single manage_manure entry with action switch (source-verified). |
| Reachable | Cash and record-cap guards; no hidden prerequisite (source-verified). |
| Executed | Handlers call engine mutations; no probe (source-verified). |
| Effective | levelKg mutates; overflow posts fine and notice (source-verified). |
| Observable | alerts + reconciliation disclose fill (source-verified). |
| Settled | pay() posts once per invocation; repeated nightly fine not guarded (source-verified). |
| Repeatable | No second-cycle probe (not probed). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Registration cost 1.2/0.8/0.4 cents per kg capacity | source-verified | manure-storage.ts:265-287 |
| Overflow fine by kind 12,000/18,000/8,000 cents | source-verified | manure-storage.ts:78-82 |
| Nightly overflow fine re-evaluated; level clamped to capacity | source-verified | manure-storage.ts:458-488 |
| AppliedTodayKg skips records flagged storageDrawn | source-verified | manure-storage.ts:424-441 |
| MAX_MANURE_FACILITIES=12, MAX_COMPOST_WINDROWS=12, MAX_MANURE_HAULS=24 | source-verified | manure-storage.ts:95-97 |

## Notes

generation uses manureReconciliation fillKg (delta of herd pool), not dailyManureKg directly; dailyManureKg remains a published helper with no storage caller in this path.
