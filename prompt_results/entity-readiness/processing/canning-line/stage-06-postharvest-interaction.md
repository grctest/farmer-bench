# Stage 6 — Postharvest interaction

Verdict: **Partial** — a graded post-harvest produce lot is accepted as canning input and its persisted book value (including the packhouse premium) is carried into the batch, but the finished lot's grade label ignores that persisted quality (High F-01). All current claims **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | `POSTHARVEST_LINES` with `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`; `process_harvest_lot` tool in the expansion group | source-verified | `engine/postharvest.ts#POSTHARVEST_LINES :46-102`; `tools/registry/crop-animal-expansion.ts` (per `lat.md/tool-catalog.md#Crop and animal expansion`) |
| Reachable | A graded produce lot (`L-…-GRADED`, product id still the crop id, unit still the crop unit, e.g. `cwt`) passes the canning input gate | source-verified | `postharvest.ts#processHarvestLot :643-661`; `value-added-processing.ts#rawInputProductId :247-255`, `#PROCESSING_LINES.canning.inputAliases :93-103` |
| Effective | `processHarvestLot` mints a graded lot with `grade = postharvestProduceGrade(lot, profile.grade)` (A/B/C/chilled ceiling) and a 7-day dated life | source-verified | `postharvest.ts:649-658`; `#postharvestProduceGrade :107-126`; `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |
| Value reaches batch | `processValueAddedBatch` books the source lot's `valueCents` into the finished-lot value | source-verified | `value-added-processing.ts#processValueAddedBatch :1039-1048` |
| Grade reaches batch | **No for produce**: finished grade is `profile.grade` ('preserved'); only flower bunches inherit source grade/storage quality | source-verified | `processValueAddedBatch :1120-1128` (F-01) |
| Expired graded lot | Intake gate refuses `EXPIRED_PRODUCT` before mutation | source-verified | `processValueAddedBatch :900-908`; `value-added-processing.ts#gradedLotSettlementBlock :527-545` |
| Age window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` bounds retained processed-mass day keys | source-verified | `postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS :184`, `#pruneProcessedDays :319` |
| Grade derivation drift | `postharvestProduceGrade` and `harvestGradeForCrop` derive grade from lot/crop state, not a caller price | source-verified | `postharvest.ts:107-126`; `crop-quality.ts#harvestGradeForCrop :2738-2745`, `#publishedTestWeightBandForCrop :2669-2684` |
| Double processing | A graded/processed lot is refused a second post-harvest pass (`ALREADY_GRADED`) | source-verified | `postharvest.ts:519-535` |

## Complete trace

- **Public tool/action and exact schema.** `process_harvest_lot` (crop-animal-expansion group, field_work domain) and `process_value_added_batch` (stage 3). No caller grade/price is read by either: `processHarvestLot` takes `(state, lotId, lineId, clock)`; `processValueAddedBatch` takes `(state, lineId, lotId, clock, packaged)`.
- **Registration / availability predicate.** Both are single admitted field_work entries; the expansion group occupies orders 141–160 and uses a stable fractional sort (`lat.md/tool-catalog.md#Crop and animal expansion`, `registry.ts:163`).
- **Handler.** `processHarvestLot` (`postharvest.ts:500-732`) validates installed line/condition, positive quantity, prior processing (`ALREADY_GRADED`), crop-share reservation, line-kind/unit fit, daily capacity, cash, trim loss, then mints `L-…-GRADED[-…]` with `grade: postharvestProduceGrade(lot, profile.grade)` (`:649-651`), `gradedAtYearIndex`/`gradedAtDay`, `gradedShelfLifeDays` and `sourceLotId` (`:656-660`). Labour/energy and the premium post to the ledger (`:676-698`). `processValueAddedBatch` then accepts that graded lot as a raw source because its product id is still a produce alias (`:921-930`) and its dated life is checked (`:903-908`).
- **Engine mutation.** Raw lot quantity/value reduced; graded lot minted; `postharvest.processedKg` day-key capped to the 7-day window (`postharvest.ts:713-728`). Canning then consumes the graded lot's units and books `consumedValueCents` (which contains the packhouse premium) into the finished lot (`value-added-processing.ts:1039-1048`, `:1113-1130`).
- **Scheduler/Night caller.** `advancePostharvestNight` runs from `labor-system.ts#runNightDomainPasses :535`, just after `advanceProcessingNight` (`:533`). Graded-lot expiry is also checked in `gradedLotSaleGate` (`value-added-processing.ts:481-512`) and at sale/production intake.
- **Persisted state and invariants.** Graded lot stamps live on the inventory lot; `assertHistoryAndGradedLots` bounds dated graded-lot stamps (`invariants-extra.ts:144`, called from `invariants.ts`), and `assertValueAddedState` validates the resulting batch (`invariants.ts:158`).
- **Observation/alert.** `get_value_added_status` publishes batch `sourceLotId`; `valueAddedObservation` publishes batch lineage (`observe-alerts.ts:2361-2363`); graded-lot expiry notices come from `advancePostharvestNight` and the graded-lot sale gate.
- **Ledger/NAV settlement.** Packhouse premium posts `inventory` debit / `other_income` credit once at grading (`postharvest.ts:684-697`); that book value flows into the canning batch at cost (`value-added-processing.ts:1047-1048`), so the finished good's NAV carries the premium but its grade label does not.

## Notes on quality authorities

- `postharvestProduceGrade` caps a produce lot's grade by persisted `storageLossPct`, `bruisePct` and `storageQuality.chillingPct` (`postharvest.ts:107-126`), and `harvestGradeForCrop` / `publishedTestWeightBandForCrop` are the state/catalog-derived harvest grade and test-weight authorities (`crop-quality.ts:2669-2745`, used by `crop-completion-harvest.ts:1456`). None of these are read by `processValueAddedBatch` for a produce/finished canning lot.
- A caller `grade` key on `process_value_added_batch` is echoed in `ignoredArgs` (`registry/value-added-processing.ts:159-172`) — so a caller cannot set the finished grade, but neither can the persisted source grade reach it.

## Resulting finding

- **F-01 (High)** — finished grade is static `preserved` for produce/canning; see `findings-and-fixes.md`. Fix should consume the persisted source grade (graded-lot `grade` or `harvestGradeForCrop`) as a ceiling, mirroring the flower branch at `value-added-processing.ts:1120-1128`.

## Limits

- No runtime probe; whether a specific seed yields a graded potato lot before canning was not executed.
