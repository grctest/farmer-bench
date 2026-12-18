# Stage 6 — Postharvest interaction (raw quality / postharvest lines → batch)

Verdict: **Partially functional** (F-01, F-04). All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Postharvest profiles exist | Pass | `POSTHARVEST_LINES` publishes `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer` (`postharvest.ts#POSTHARVEST_LINES`, `:46-102`); `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`:184`); `processHarvestLot` (`:500-...`) | source-verified |
| Grade derivation resolved | Pass | `postharvestProduceGrade` caps a graded lot by persisted storage loss, bruise and chilling (`:107-126`); `harvestGradeForCrop` derives grade from crop/lot state (`crop-quality.ts:2738`) — **PH-02/PH-04 resolved**; neither takes a caller price argument | source-verified |
| Raw-lot lineage / shelf-life gate | Pass | A graded raw lot's dated life is respected at processing: `isGradedLotId(source.id)` → `gradedLotSettlementBlock` → `EXPIRED_PRODUCT` before any mutation (`value-added-processing.ts:900-908`) | source-verified |
| Raw product routing | Pass | `rawInputProductId('milk') === 'milk'` (`:246-255`); aliases validated at `:921-930`; a caller cannot rename the raw product via a label | source-verified |
| Raw **quality** feeds the finished batch | **Fail** | Finished lot grade is `profile.grade` (`'artisan'`) for every non-flower source (`:1120-1125`); `postharvestProduceGrade` and `harvestGradeForCrop` have no caller in `value-added-processing.ts` (grep: only `postharvest.ts:651` and `crop-completion-harvest.ts:1456`); milk component/SCC grade from `milkGrade` is not carried | source-verified |
| Postharvest **value** feeds the batch | Pass | Postharvest premium is stamped into the raw lot's `valueCents` by `processHarvestLot` (`:616-626`); `processValueAddedBatch` books `consumedValueCents` from that lot (`:1039-1048`) | source-verified |
| Observable | Pass | `valueAddedObservation` discloses `sourceLotId`, `processedKg`, output grade/value; `get_value_added_status` discloses batch provenance | source-verified |

## Complete trace

- **Public tool / action:** `process_harvest_lot` (postharvest domain) mints `*-GRADED` lots; `process_value_added_batch` consumes them. No caller label (`grade`, `priceCents`) reaches either engine path.
- **Registration / availability:** postharvest tools live in `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` per `lat.md/tool-catalog.md`; value-added entries are single-registered (stage 3).
- **Handler:** `postharvest.ts#processHarvestLot` grades via `postharvestProduceGrade(lot, profile.grade)` (`:649-651`) and stamps a 7-day life (`:656-660`); `value-added-processing.ts#processValueAddedBatch` checks the dated life (`:903-908`) but stamps `profile.grade` on output (`:1120-1125`).
- **Engine mutation / Night:** `advancePostharvestNight` ages graded lots (`labor-system.ts:535`); `advanceProcessingNight` ages finished lots (`:533`).
- **Persisted state / invariant:** graded lots carry `gradedAtYearIndex/gradedAtDay/gradedShelfLifeDays/gradedSpoiled/sourceLotId` (`:168-174`); finished lots carry `processedFromLotId`.
- **Observation / alert:** `gradedLotSaleGate` / `gradedLotSettlementBlock` expose expiry and withdrawal; `get_value_added_status` exposes finished-lot grade.
- **Ledger / NAV:** postharvest premium and processing cost are both capitalised into lot value (no minting).
- **Scope note:** for a dairy butter line the raw input is milk, so the four crop postharvest lines are not normally on the path; they matter only if an agent first grades a raw lot. The finding is that even then, persisted source grade/quality is not carried into the finished good.
