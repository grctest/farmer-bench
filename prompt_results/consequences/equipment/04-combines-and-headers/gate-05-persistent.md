# Gate 5 - Persistent

**Verdict: Fully functional (source-verified).** Wear, settings, repair debt,
lot grade/contamination, wet holding and missed-window effects survive the documented
boundaries. No reset writer was found on the crop-year rollover for these seams.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | Any tool that writes machines/lots (harvest, configure, repair, lay-up, drying, storage, sale). |
| Registration/availability predicate | As gate 1. |
| Handler | As gate 1. |
| Engine mutation | Machine and lot records are immutable spreads; no rollover pass clears them. |
| Scheduler/Night caller | `clock.ts#advancePhase` rolls day 365 into the next `yearIndex`; the machinery pass re-reads persisted fields per year (`machineLaidUpForYear`, `layUpProtectionActive`, cold-exposure count by `lastColdExposureYearIndex`). |
| Persisted state | `condition`, `engineHours`, `lastServiceEngineHours`, `combineSettings`, `calibrationDays`, `headerId`, `configure`, `outOfService`/`readyTick`, `laidUp`/`layUpYearIndex`, `upkeep` debt, lot `grade`/`moisturePct`/`storageQuality`/`wetHoldingHours`/`donRiskPct`/`combineLossApplied`. |
| Observation/alert | `get_machinery_status` reads the persisted stamps; storage grade readouts read the lot record. |
| Recovery action | Paid repair/calibration/drying/cleaning only; no free reset. |
| Buyer/disposal result | Every outlet prices the same persisted lot (`effectiveGradeForLot`, `settledLotPriceCents`); sale quote reads persisted condition/hours (`machineSaleQuoteCents`). |
| Ledger/NAV settlement | Snapshot round-trip is canonical (`canonical.ts#canonicalHash`, `invariants.ts#assertStateInvariants`); NAV recomputes from persisted state, not counters. |
| Exact source symbol | `machinery.ts#machineLaidUpForYear`; `machinery-system.ts#layUpProtectionActive`, `#applyMachineColdExposure`; `storage-logistics.ts#transferGrainLot`; `drying.ts#effectiveGradeForLot`; `scoring.ts#computeNav`. |
| Evidence class | source-verified; persistence contract also committed-artifact in `lat.md/state-model.md` and `lat.md/persistence.md`. No runtime probe (no 730-day replay executed). |

## Boundary checks

| Boundary | Result |
|---|---|
| Phase/tick | Machine writes are keyed by persisted state; notices dedupe by stable ids (`addNoticeOnce`, `uniqueNoticeId`). |
| Crop year (365 -> 1) | No writer resets condition, hours, settings, calibration, lot grade or debt. Lay-up protection is year-scoped by design and expires; cold-exposure count is read per year and does not erase past damage. |
| Sale/storage move | `transferGrainLot` keeps the lot quality record and clears only stale co-storage stamps. |
| Snapshot/replay | Canonical state hashing and invariants reject corrupt rows; once keys (`repairLedgerOnceKey`, fire/cleanup keys, drying once keys) block duplicate cash on replay. |
| 730-day stored-lot memory | Storage aging clocks are day-based and not cleared at year rollover; the 730-day variant was reasoned from source, not executed. |
