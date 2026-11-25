# Stage 4 — Outbreak (biosecurity)

**Stage verdict:** Partially functional.

**Scope:** `advanceHerdDisease`, `advanceAnimalsSeir` for detailed herds, seeded infection pressure/severity/quarantine/mortality; `manage_livestock report_disease`/`reportable_disease`/`disease_order` for `orderStandstill`; live outbreak vs caller-created order and the reportable-pathogen closed set.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock-followups.ts` (309–367) | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`pathogen`, `standstillDays`, `severity`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to report followup. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts` (309–367) | source-verified | Passes caller standstill days/severity. |
| Engine mutation | `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (100–128), `#REPORTABLE_PATHOGENS` (16), `#NATURAL_NOTIFIABLE_PATHOGENS` (32), `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` | source-verified | Closed pathogen set; caller duration clamp only at ≥1. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-detail-tick.ts` (233) | source-verified | Disease advances Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Disease state bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts` (1265–1276,1393) | source-verified | Standstill/quarantine disclosed. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Treatment/violation costs post. |

## Positive path

Natural outbreaks of notifiable pathogens are auto-standstilled (`NATURAL_NOTIFIABLE_PATHOGENS`, `isNotifiablePathogen`), a caller order on a non-reportable pathogen returns `reportable:false` (livestock-reportable.ts:104–110), and detailed herds advance through `advanceAnimalsSeir` in `livestock-detail-tick.ts:233`; `reportDiseaseFollowup` marks `source:'live_outbreak'` for a genuine outbreak.

## Negative / guard path

`orderStandstill` accepts caller `standstillDays`/`severity` and clamps only to `Math.max(1, floor(...))` and severity `[0.1,1]` (livestock-reportable.ts:112–119). The followup passes `numberArg(input,'standstillDays',30)` regardless of whether the order comes from a live outbreak, so a reporter can shorten the calibrated trace-back lock (e.g. ASF swine) to one day while still quarantining the herd.

## Findings

- BS-02 (Medium): caller-trusted standstill duration — [findings-and-fixes.md](findings-and-fixes.md).
