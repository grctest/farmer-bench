# Gate 5 - Persistent

Verdict: **Partially functional.** Failed stands, seedbank, pathogen pressure, lot condition and receivables survive ticks, phases and the year boundary; the unharvested sunflower marker does not persist because it is never written (F6).

Audit identity: seed 1, standard ruleset, 730-day reasoning for year-boundary claims, full observability, herd livestock detail, baseline perturbation, standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard crop tools |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | `fieldHistory` rows, `weedSeedbank`, `cropStand`, lot state, ledger |
| Scheduler/Night caller | `clock.ts#advancePhase` (year rollover), `market-system.ts` Night |
| Persisted state | `fields[]`, `inventory[]`, `ledger.postings`, `scheduled[]`, `workOrders[]` |
| Observation/alert | failed-stand status; field history hints; storage alerts |
| Recovery action | terminate/replant, longer rotation, drying/aeration, disposal |
| Buyer/disposal gate | grade and refusal gates |
| Ledger/NAV settlement | NAV includes stored lots and growing crop (`crop-valuation.ts#growingCropValueCents`) |
| Source symbols | `clock.ts#advancePhase`; `field-history.ts#withFieldHistory` (seeds a planting row without yield), `#hasUnharvestedHistoryMarker`, `#unharvestedHistoryMarkers`, `#UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER` 0.06, `#UNHARVESTED_CARRYOVER_FITNESS_FLOOR` 0.82; `agronomy.ts` expiredPerennial branch |
| Evidence class | source-verified |

## Persistence assertions (source-derived)

| State | Survives day 365? | Mechanism |
|---|---|---|
| A failed sunflower stand | Yes until explicitly terminated or replanted. `advanceCropStandTick` returns a failed stand unchanged; `applyPlantCompletion` refuses a new plant unless the order is a replant of a failed stand. | `phenology.ts#advanceCropStandTick`; `crop-completion.ts#applyPlantCompletion` |
| An unharvested mature stand | Yes. Nothing in the clock/year path clears `cropStand`; harvest remains possible in a later year. | `clock.ts#advancePhase` |
| Weed seedbank | Yes. `advanceWeedSeedbank` persists on the field. | `soil.ts#advanceWeedSeedbank` |
| Sclerotinia pressure | Yes. Derived from the last four history seasons each year. | `crop-quality.ts#rotationPathogenPressure` |
| Lot moisture/grade/storage loss | Yes. Stored on the lot and aged each Night. | `market-system.ts` Night shrink; `drying.ts#grainGradeAfterStorageDays` |
| Receivables / debts | Yes. Ledger postings persist and NAV reads them. | `ledger.ts`, `scoring.ts#computeNav` |
| Unharvested-sunflower carryover marker | **No.** No planting-time history row is written (`withPlantingHistoryQuality` has no caller), and the marker table omits sunflower, so no successor penalty is derived. | `field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#withPlantingHistoryQuality` |

## Year-boundary result

An unharvested sunflower field does not mint phantom pounds or cash: the stand keeps its GDD and quality and the lot is only created at harvest. The gap is the opposite of a mint - the abandoned stand leaves no planting-time history row and sunflower has no marker, so no successor is penalized (F6). No silent reset of compaction, seedbank, stand or receivables was found.
