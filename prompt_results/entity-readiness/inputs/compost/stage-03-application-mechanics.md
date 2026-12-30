# Stage 03 — Application mechanics

**Stage verdict: partially functional.** `applySoilAmendment` records a real
dated amendment on the field and returns the published factors (uptake 1.04,
water +0.08, N 18 kg/ha over 365 days), and the nitrogen credit is amortised
into real soil each tick. However, the uptake and water factors are consumed only
by the whole-field tick; zoned stands (the default `realism_v1` path) ignore
them (H-1), and the out-of-window rejection is a harness fault (C-1).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Profile constants: uptake 1.04, water 0.08, N 18, persistence 365 | pass | source-verified | `AMENDMENT_PROFILES.compost` (`soil-amendments.ts:28-37`) |
| Application writes a real persisted record on the field | pass | source-verified | `applySoilAmendment` (`:222-337`) appends to `FieldState.amendments` |
| Amortised N credit enters the soil pool each tick (18 kg/ha total) | pass | source-verified | `amendmentNitrogenCreditPerTick` (`crop-nutrients.ts:42-62`); `agronomy.ts:1451-1461` calls `applyNutrientFlux` |
| Uptake factor multiplies whole-field crop quality | pass | source-verified | `agronomy.ts:1879` (`physicalQualityRaw * amendmentUptakeFactor`) |
| Water-holding factor multiplies whole-field water quality | pass | source-verified | `agronomy.ts:2048` (`waterQuality * amendmentWaterFactor`) |
| Zoned stands receive uptake/water effects | **fail** | source-verified | `qualityForZone` (`agronomy.ts:2203-2355`) never reads either factor; `crop-zones.ts`/`spatial/` contain no amendment call (H-1) |
| Factors capped and neutral when inactive | pass | source-verified | `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`; `amendmentUptakeFactor` / `amendmentWaterFactor` return 1 with no active record (`soil-amendments.ts:479-507`) |
| 365-day duration survives the year boundary | pass | source-verified + committed-artifact | `amendmentDurationDays`, `isActiveAmendment`, `untilYearIndex` (`:179-210`, `:305-314`); `tests/unit/engine/enh-input-market-honesty.test.ts:363-401`, `tests/unit/tools/wave-c-regenerative.test.ts:112-131` |
| Records bounded by `MAX_AMENDMENTS_PER_FIELD = 6` | pass (but never pruned — C-2) | source-verified | `:59-64`, invariant `invariants-extra.ts:566-580` |
| Same-day duplicate is idempotent | pass | source-verified | `:255-263` returns `{ ok: true, costCents: 0 }` |
| Charge uses published rate/units (4,200¢/acre) | pass (single source issue C-3) | source-verified | `catalogAmendmentPriceCentsPerAcre` (`:90-100`) × `field.acres` (`:288-300`) |

## End-to-end trace

- **Public tool:** `apply_soil_amendment`, phase `M/A/E`, domain `field_work`,
  closed provider schema (`amendment_id`, `field_id`).
- **Handler → engine:** `soilAmendmentToolEntries[0].invoke`
  (`registry/soil-amendments.ts:52-81`) → `applySoilAmendment`
  (`engine/soil-amendments.ts:222-337`).
- **Mutations (singular step):** validate field (`UNKNOWN_FIELD`), stage window
  (`OUT_OF_WINDOW`), profile + catalog price (`UNKNOWN_PRODUCT`), record cap
  (`RECORD_CAP_EXCEEDED`), idempotency (same day → no-op), over-application
  count (≥ 2 active same id → 900¢/acre penalty), inventory consumption
  (`consumeAmendmentInventory`), cash sufficiency (`INSUFFICIENT_FUNDS`), then
  append the `AmendmentRecord` and post one balanced ledger entry.
- **Scheduler/Night caller:** no dedicated work order or Night pass. The
  existing tick systems consume the record:
  `agronomy.ts#createAgronomySystem` per tick for the N credit (`:1451`) and the
  whole-field quality factors (`:1879`, `:2048`);
  `crop-nutrients.ts#amendmentNitrogenCreditPerTick` (`:42`).
- **Persisted state:** `FieldState.amendments: AmendmentRecord[]` with
  `{ id: 'AM-<year>-<day>-<n>', amendmentId, appliedYearIndex, appliedDay,
  untilDay, durationDays, untilYearIndex, overApplicationPenaltyCents? }`.
- **Invariants:** `assertStateInvariants` → `assertCropAnimalCareState`
  (`invariants-extra.ts:566-580`) enforces the 6-record cap, valid amendment id,
  day bounds and `untilDay ∈ [appliedDay, 730]`.
- **Ledger/NAV:** debit `fertilizer`; credit `cash` (cash path) or credit
  `inventory` + `cash` (penalty); cash reconciled from the ledger
  (`accountBalanceCents(ledger, 'cash')`). NAV sees the inventory lot until
  consumed.
- **Observation:** `get_amendment_status` (`registry/soil-amendments.ts:84-116`)
  returns `records`, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`;
  `fieldDecisionProjection.amendmentProfile` (`observe-alerts.ts:4094-4149`)
  returns slots, caps, per-record remaining days and active flags.

## Notes

- `recordPrepaidAmendment` (`soil-amendments.ts:440-478`) is the separate seed
  lot path (not compost).
- No "seed state" mutation applies to compost; the record is field-local.
- The 18 kg/ha N credit enters the field soil pool, so it is exposed to
  `nitrateLeachingKgHa` (`soil.ts:494`) and denitrification in
  `updateSoilWithFlux`. Compost credits no P/K, so `runoffForField`
  (`soil.ts:1394`) does not apply.
- Runtime path not probed.

