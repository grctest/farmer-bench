# Stage 6 — Postharvest interaction and source quality

**Verdict: Partial.** The raw lot's *value* and *expiry gate* feed the batch; its *grade/quality* do not.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed | Pass | `engine/postharvest.ts#POSTHARVEST_LINES` (wash/pack, hydro/forced-air cooler, grader/sizer; `:46`), `buildPostharvestLine`, `processHarvestLot` (`:500`), tool group `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`. |
| Processing window | Pass | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`postharvest.ts:184`), used at `:319`; graded lots carry `gradedAtYearIndex`/`gradedAtDay`/`gradedShelfLifeDays` (`:656-658`). |
| Source grade derived from state | Pass | `postharvestProduceGrade` (`postharvest.ts:107-126`) caps grade by persisted `storageLossPct`, bruise and chilling; graded lot grade is set from it at `:651`. **Resolved since prior audit (PH-02/PH-04)**. |
| Expired graded lot refused at intake | Pass | `processValueAddedBatch` calls `gradedLotSettlementBlock` and refuses `EXPIRED_PRODUCT` before mutation (`value-added-processing.ts:903-908`). |
| Raw value reaches batch | Pass | `consumedValueCents = source.valueCents` (proportional) feeds `outputValueCents` (`:1039-1048`). |
| Raw grade/quality reaches finished lot | **Fail (F-01 / CL-04)** | Finished lot grade is `flowerSource && source.grade ? source.grade : profile.grade` (`:1120-1125`); a `freezing` produce lot is not a flower source, so grade is always the static `'frozen'`. `storageQuality` is copied only for `flowerSource` (`:1126-1128`), so a graded/premium/chilled produce lot loses its grade and storage-quality stamp at the freezing bench. |
| Withdrawal provenance | Pass | Only the consumed lot's own `sourceHerdId` is probed (`:931-954`); inherited withdrawal tick stored on the batch (`:583-585,1067-1069`). |

## Complete trace

- **Public tool/action and schema**: `process_harvest_lot` (postharvest bench, `cropAnimalExpansionToolEntries`) produces a `-GRADED` lot; `process_value_added_batch` consumes it. Graded lot keeps `productId` (e.g. `potato`), so `rawInputProductId`→`produce` and the alias gate admits it.
- **Registration/availability**: `process_value_added_batch` un-gated `field_work`/`M/A/E`; graded-lot intake is reflexive on `isGradedLotId(source.id)`.
- **Handler**: `engine/postharvest.ts#processHarvestLot` (`:500-…`); `engine/value-added-processing.ts#processValueAddedBatch` (`:887-1190`).
- **Engine mutation**: graded lot minted with state-derived grade and dated life; finished lot minted with static line grade and no `storageQuality` for produce.
- **Scheduler/Night caller**: `advancePostharvestNight` (`labor-system.ts:535`) ages graded lots; `advanceProcessingNight` (`:533`) ages finished lots.
- **Persisted state/invariants**: graded-lot stamps on `inventory[]`, `valueAdded.batches[].sourceLotId`, `sourceProductId`; `assertValueAddedState` and inventory invariants apply.
- **Observation/alert**: graded lot's own sale gate `gradedLotSaleGate` still enforces expiry/withdrawal at every outlet — the lost grade affects the *finished good*, not the graded lot's own sale.
- **Ledger/NAV settlement**: graded lot's booked value is carried into the finished lot; no caller price enters.
- **Evidence class**: source-verified.

Open finding: **F-01 (High)** — static finished grade severs the advertised postharvest-quality→finished-good link; **F-01 also covers the `storageQuality` omission**. Suggested fix: derive the finished grade with `postharvestProduceGrade(source, profile.grade)` (or the persisted graded-lot grade) capped by the profile, and carry `storageQuality` for all lines, so a graded/bruised/chilled raw lot cannot yield a better finished grade and oilseed/freezing economics follow persisted quality.
