# Stage 4: Outbreak

## Verdict

**Partially functional.** Both herd-level and detail-level outbreak paths run at Night; standstill ordering ignores caller-shortened duration for calibrated reportables.

## Public surface and trace

- **Public tool / action:** manage_livestock action=report_disease|reportable_disease|disease_order
- **Exact schema / aliases:** pathogen from REPORTABLE_PATHOGENS; standstillDays/severity accepted but ignored/clamped for calibrated pathogens.
- **Registration & availability predicate:** manageLivestockFollowups (registry-livestock-followups.ts:409-427).
- **Handler:** orderStandstill (livestock-reportable.ts:201).
- **Engine mutation:** Writes herd.disease with quarantined=true, daysRemaining standstillDaysFor(pathogen).
- **Scheduler / Night caller:** advanceHerdDisease (livestock-tick.ts:896) and advanceAnimalsSeir (livestock-detail-tick.ts:233).
- **Persisted state & invariants:** herd.disease; detail animal SEIR state.
- **Observation / alert:** standstill_status; reportablePathogens list in response (:427).
- **Ledger / NAV settlement:** Mortality removes head/value; no cash until sale.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Three action aliases (source-verified). |
| Reachable | Livestock domain (source-verified). |
| Executed | Order handler live (source-verified). |
| Effective | Quarantine and standstill block movement (source-verified). |
| Observable | standstill_status discloses remaining days (source-verified). |
| Settled | No immediate cash (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Calibrated standstill days ignore caller standstillDays | source-verified | livestock-reportable.ts:205-227 |
| Severity clamped 0.1..1 for non-HPAI | source-verified | livestock-reportable.ts:228-233 |
| Detail SEIR live caller | source-verified | livestock-detail-tick.ts:233 |

## Notes

No additional stage-specific notes.
