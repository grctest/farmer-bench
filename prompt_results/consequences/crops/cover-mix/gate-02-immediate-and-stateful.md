# Gate 2 — Immediate and stateful (`cover_mix`)

Verdict: **Pass** [source-verified]. The first material effect of every reachable action changes persisted state, not just a notice.

## Trace tuple

- **Public tool/action and schema**: `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `terminate_crop`, `harvest_field` [source-verified: `src/farmbench/tools/registry/intercropping.ts`; `src/farmbench/tools/registry/field-work.ts`].
- **Registration/availability predicate**: as Gate 1; `graze_cover_crop` only with a live herd.
- **Handler**: `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`; work-order path `applyFieldOperationCompletion` → `applyCoverTermination` → `terminateIntercrop`; harvest path `applyHarvestCompletion`.
- **Engine mutation** (first persisted effect):
  - `plant_intercrop` → `field.intercrop = {companionId, plantedYearIndex, plantedDay, grazing: []}` and `field.forageKgHa += INTERCROP_PROFILES[companion].forageKgHa`; seed cost posted to `seed`/`cash` [`intercropping.ts` 184-207].
  - `graze_cover_crop` → `field.forageKgHa` down, `field.coverGrazingPaddock`/`coverGrazingHistory` or `intercrop.grazing` appended, herd `feedReserveKg`/`feedReserveValueCents`/`manureKg` up, small soil N increase, labour debit [`intercropping.ts` 362-411].
  - `terminate_intercrop` → `soil.nitrogenKgHa` up via `applyNutrients`, `residueKgHa += biomass × 0.6`, `forageKgHa = 0`, `intercrop.terminatedYearIndex/Day` [`intercropping.ts` 454-469].
  - `terminate_crop` (whole-field cover) → stand cleared, field history row, `weedSeedbank × 0.85`, soil N, residue, optional 5,000¢/ac posting [`crop-operations.ts` 1492-1573].
- **Scheduler/Night caller**: scheduler completion loop [`scheduler/index.ts` 2583-2706]; agronomy tick [`agronomy.ts` 1481-1492, 2057-2065].
- **Persisted state**: `intercrop`, `coverGrazingPaddock`, `coverGrazingHistory`, `forageKgHa`, `weedSeedbank`, `fieldHistory`, `serviceCreditPostedYearIndex`, herd feed reserve, ledger.
- **Observation/alert**: `get_intercrop_status` returns `ageDays`, `forageKgHa`, `nitrogenCreditKgHa`, `restDays`, `parasiteLoad`, `terminationEligible`, `qualityFactor` [source-verified: `registry/intercropping.ts` 142-190].
- **Recovery action**: graze later, terminate later, re-seed.
- **Buyer/disposal gate**: none applies to growing cover.
- **Ledger/NAV settlement**: seed debit at plant; labour debit at graze; no revenue at termination except the service credit; herd feed reserve is an inventory NAV component [`scoring.ts` 776-778].
- **Exact source symbols**: `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `applyCoverTermination`, `advanceWeedSeedbank`, `coverMixBiomassKgHa`.
- **Evidence class**: source-verified.

## Proof

- `plant_intercrop` persists the intercrop record and increases `forageKgHa`; the ledger posting is balanced (`seed` debit / `cash` credit) and `finance.cashCents` is re-derived from the ledger [`intercropping.ts` 134-154, 196-206].
- `graze_cover_crop` persists a bounded `CoverGrazingRecord` (`GRAZE-<field>-<year>-<day>-<n>`) and moves herd feed/manure state [`intercropping.ts` 362-404].
- The agronomy tick advances the cover stand's GDD and rewrites `field.forageKgHa` from `coverMixBiomassKgHa` every tick while a `cover_mix` stand exists [`agronomy.ts` 2057-2065].
- `advanceWeedSeedbank` is invoked every field every phase (1/4 day), so `weedSeedbank` is a live persisted value [`agronomy.ts` 1481-1492].

## Failures

None for this gate. Note for later gates: the same writes are what make the grazing mint (Gate 10) and the forage overwrite (Gate 3) possible.
