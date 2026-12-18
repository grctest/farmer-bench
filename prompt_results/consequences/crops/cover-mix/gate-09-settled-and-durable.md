# Gate 9 — Settled and durable (`cover_mix`)

Verdict: **Partially pass** [source-verified]. The service credit is memo-deduped and survives replay on the whole-field route, but it never settles on zoned fields, and the N credit has more than one settlement route for the same stand.

## Trace tuple

- **Public tool/action and schema**: `terminate_crop` (work order) → `applyCoverTermination`; `terminate_intercrop`; `harvest_field` on cover; `graze_cover_crop`.
- **Registration/availability predicate**: as Gate 1.
- **Handler**: `applyFieldOperationCompletion`, `terminateIntercrop`, `applyHarvestCompletion`.
- **Engine mutation**: soil N via `applyNutrients`, residue, `weedSeedbank`, `fieldHistory`, ledger posting for the service credit, `serviceCreditPostedYearIndex`.
- **Scheduler/Night callers**: `postWorkOrderCosts` and the completion loop [`scheduler/index.ts` 2537-2622]; `applyCropWorkOrderCompletion` [2689-2705]; `applyZoneDECommit` [2657-2670].
- **Persisted state**: `LedgerState.postings` (memo `cover_mix soil service credit: <field> year <n>`), `field.serviceCreditPostedYearIndex`, `field.fieldHistory`, soil N pools.
- **Observation/alert**: `scoreFarmRun.serviceCreditCents`, `stewardshipSignals`, field view.
- **Recovery action**: n/a after settlement.
- **Buyer/disposal gate**: n/a (no lot).
- **Ledger/NAV settlement**: `postLedgerEntry` cash debit / `other_income` credit [`crop-operations.ts` 1541-1557]; `soilServiceCreditCents` sums unique memos [`scoring.ts` 1159-1176]; cash is part of NAV.
- **Exact source symbols**: `SOIL_SERVICE_CREDIT_MEMO`, `soilServiceCreditCents`, `postLedgerEntry`, `serviceCreditPostedYearIndex`, `zonedCoverTerminationNitrogenKgHa`.
- **Evidence class**: source-verified; no replay executed.

## What settles once

- The service credit is guarded twice: `coverCreditAlreadyPosted = hasHistoryRecordForCropYear(field.fieldHistory, 'cover_mix', year)` before writing [`crop-operations.ts` 1494-1498], and the memo-keyed dedupe in `soilServiceCreditCents` [1163-1175]. A second whole-field termination in the same field-year cannot post a second credit.
- The posting is a balanced entry, so `finance.cashCents` and the ledger stay reconciled.

## Failures

- **F-02 (High): no settlement on zoned fields.** The only service-credit writer is the whole-field branch; every opening field is zoned, so the 5,000¢/ac income never posts there. `serviceCreditPostedYearIndex` is never written on that route either.
- **F-03 (High): N settles differently per route** (0–42.6 kg/ha scaled, 42.6 per zone, 42.6 + organic matter + compaction relief, or a fixed 43 kg/ha) for the same terminated stand [`crop-operations.ts` 1486-1491; `crop-completion-harvest.ts` 609-636; `intercropping.ts` 454].
- **F-09 (Medium): the watermark is not the dedupe authority.** `serviceCreditPostedYearIndex` is written [`crop-operations.ts` 1562] and read only by the observation [`observability.ts` 1155-1160]; the actual guard is the bounded `fieldHistory`, and `withFieldHistory` replaces a year's row for any later crop [`field-history.ts` 24-46].
- **F-14 (Low): zoned N history key mismatch.** `terminateZoneCover` records `yearIndex: zone.plantingYear`, while `zonedCoverTerminationNitrogenKgHa` matches `entry.yearIndex === clock.yearIndex`; a second pass over an already-terminated zone is credited only when planting and termination share a year, and same-year sequences can be credited twice [`crop-zones.ts` 997-1004; `crop-operations.ts` 1427-1436].
- **No double-post found on the whole-field route:** after `applyCoverTermination` clears the stand, the later `applyCropWorkOrderCompletion` `terminate_crop` branch sees no stand and returns unchanged [`crop-completion.ts` 1778-1788], and zoned D/E ops skip that branch entirely [`scheduler/index.ts` 2674-2679].
