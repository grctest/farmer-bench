# Stages: compost windrow

All rows `source-verified`. No runtime probe. Constants: `src/farmbench/engine/manure-storage.ts` `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` (`:102-104`), turn labour 1.5h (`:105-106`), cure labour 2h (`:108-109`), `MAX_COMPOST_WINDROWS = 12` (`:112`).

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Identity and registration | `buildCompostPile` (`:862`) creates a windrow from a facility; **`MANURE_STORAGE_KINDS` has only pit/lagoon/stockpile** (`:89-93`), so a windrow is not a storage kind (F-02); `MAX_COMPOST_WINDROWS = 12` bounds it | Partial |
| 2 | Daily generation and storage dynamics | `dailyManureKg` (`:528`) + `advanceManureStorageNight` (`:559`, `finance-system.ts:186`) fill facilities and cure windrows on the `manure.compost` stream (`:625-682`) | Pass |
| 3 | Hauling, composting and land return | `haulManure` (`:747`), `buildCompostPile` (`:862`), `turnCompost` (`:936`, 7-day cooldown, 3 turns), `applyFinishedCompost` (`:985`) → `applySoilAmendment` and setback/winter gates | Pass |
| 4 | Compliance and deadlines | Cure needs 3 turns **and** 60 days (`:651-654`); there is **no dated late-turn penalty** (F-03) | Partial |
| 5 | Application gates and setbacks | `manureSetbackCheck` + `manureWinterSpreadAssessment` + state variance in `applyFinishedCompost` (`:1020-1090`) | Pass |
| 6 | Live path versus advisory | Turn/cure/apply are live through `manage_manure`; turn labour is deferred (F-01) | Partial |
| 7 | Observation and alerts | `manureAlerts` surfaces windrow states (`:1169`); no field-scout facility read (F-05) | Partial |
| 8 | Failure modes and recovery | `PREREQUISITE` (7-day cooldown), `ALREADY_CONTAINED`, `NOT_READY`, `NOT_FOUND`, `UNSUPPORTED`, `UNKNOWN_FIELD`; each leaves state and cash unchanged | Pass |
| 9 | Profit, invariants and repeatability | Mass conservation via the shared storage ledger; **hardcoded 12/12/24 caps** (F-04); no 365-day run | Not verifiable |

## Notes

- Cure labour is charged once (`curedOnYearIndex` guard, `:655-675`), and the charge is the **accumulated** turn hours plus 2 cure hours.
- Finished share is `floor(feedstockKg × 0.55)` with the remainder booked as documented shrink (`:921-922`).
