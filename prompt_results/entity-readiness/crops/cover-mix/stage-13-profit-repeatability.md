# Stage 13 — Profit, invariants and repeatability

**Verdict: Not verifiable from runtime; technically partial** (source-verified + source-derived). No 365-day probe was run.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| Service credit once per field-year in ledger | `crop-operations.ts#applyCoverTermination`; memo `cover_mix soil service credit: <field> year <n>` | source-verified |
| Score reads the credit | `scoring.ts#soilServiceCreditCents` (unique-by-memo sum) + `scoreFarmRun` → `serviceCreditCents` | source-verified |
| One-shot watermark persists | `FieldState.serviceCreditPostedYearIndex`; `hasHistoryRecordForCropYear(field.fieldHistory, 'cover_mix', year)` | source-verified |
| Invariants survive a tick | `state/invariants.ts#assertStateInvariants` runs per tick; no cover-specific money/bulk invariants | source-verified |
| Second-cycle repeatability | `ROTATION_INTERVAL_YEARS.cover_mix = 0`; rotation penalty does not block a repeat cover | source-verified |
| No sale revenue | `harvestToInventory` / `harvestZone` refuse cover_mix lots | source-verified |
| Route-dependent economics | whole-field posts the credit; zoned path does not; `plant_intercrop` never posts it (F1, F3) | source-verified |

## Source-derived reconciliation (40-acre opening field, seed irrelevant to cents)

All figures are **source-derived**, not runtime-probed.

| Path | Seed/operation cost | Service credit | N credit (full biomass) | Net cash in year |
| --- | --- | --- | --- | --- |
| `plant_field` cover_mix (no seed inventory) → whole-field terminate | 0 ¢ (F7) | 40 × 5,000 = 200,000 ¢ | 38 lb/ac = 42.59 kg/ha to soil | **+200,000 ¢** |
| `plant_field` cover_mix (no inventory) → **zoned** terminate (default opening) | 0 ¢ | 0 (F1) | flat 38 lb/ac averaged | **0 ¢** |
| `plant_intercrop` `cover_mix` (4,600 ¢/ac) → `terminate_intercrop` | 40 × 4,600 = 184,000 ¢ | 0 (F3) | flat 43 kg/ha | **−184,000 ¢** |
| Failed/winterkilled stand, whole-field terminate | 0 ¢ | 200,000 ¢ (F2) | 0 | **+200,000 ¢** |

Follow-on economics (not cash in this year): +2 % rotation quality on the next crop (whole-field `fieldHistory` `last === 'cover_mix'`) and −0.05 weed-pressure offset, both presence-based rather than biomass-weighted; the 38 lb/ac N credit enters soil N at termination (`applyNutrients`).

## Repeatability

- A second cover season is not blocked by rotation (`ROTATION_INTERVAL_YEARS.cover_mix = 0`).
- The one-shot credit guard is per field-year, so a second year re-posts (expected), but the zoned route posts nothing.
- Every route that books a `cover_mix` lot is blocked at lot-mint/price authority (`UNSELLABLE_CROP`/`UNPRICED_CROP`), so repeatability cannot mint cash through a sale.

## Guard paths that need coverage

- Failed establishment → service credit must drop (F2).
- Late termination (after `terminationWindow` endDay 151) → no seed-set/weed penalty exists (Stage 8).
- Attempted `sell_spot`/`settle_elevator` of a forced cover_mix lot → refused (`UNPRICED_CROP` / `UNSELLABLE_CROP`).
- Zoned mature cover_mix harvest → should refuse up-front (F8).

**Verdict: Not verifiable / technically partial.** The entity loop is real but route-dependent and un-gated; a fixed-seed 365-day run cannot be claimed as passing from source alone.
