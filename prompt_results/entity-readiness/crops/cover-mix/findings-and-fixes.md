# Findings and fixes — Cover crop mixes (`cover_mix`)

Severity rubric: **Critical**, **High**, **Medium**, **Low** as defined by the prompt. Every current finding is **source-verified** against the current tree; prior folder text is a `committed-artifact` (2026-11-28) used only to preserve IDs. No runtime probe was run.

## CM-01 — Grazing seam is domain-gated behind livestock for a no-herd persona

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `graze_cover_crop` sets `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'` (tools/registry/intercropping.ts:49-54), while `terminate_intercrop` stays available (:89). The recorded persona does not run livestock, so the grazing half of the documented seam is unreachable even though `grazeCoverCrop` itself is live in `engine/intercropping.ts`. Source-verified.

**Exact fix:** Add a custom-grazing contractor capacity input to `tools/registry/intercropping.ts#graze_cover_crop` so a no-herd farm can book grazing, or document termination as the only persona seam.

**Regression scenarios:**

- Positive: A no-livestock farm books a hired grazer and still receives manure/biomass effects.
- Negative: A no-livestock `graze_cover_crop` call still fails with its prerequisite and mutates no state.

## CM-02 — Soil-temperature gate is 4 °C while the GDD base is 0 °C

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** Catalog `cover_mix.json#gdd.base_c = 0` while `PLANTING_SLOPES.cover_mix.minSoilTempC = 4` (timing-curves.ts:134-141); both are live. The prompt states the establishment gate is 0 °C. Source-verified drift.

**Exact fix:** Correct the prompt to state a 0 °C GDD base and a 4 °C seedbed gate, or align the slope gate to 0 if the GDD base is intended as the gate.

**Regression scenarios:**

- Positive: A 3 °C seedbed is refused while GDD still accrues above 0 °C.
- Negative: Changing the gate does not alter the null-price/no-yield economics.

## CM-03 — Service-credit watermark is field-year, not a general once-per-crop guard

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** The 5,000¢/ac service credit is guarded only by `field.serviceCreditPostedYearIndex !== completedClock.yearIndex` (crop-operations.ts:1142-1175); the history write at :1117 uses `withFieldHistory`, not `withFieldHistoryOncePerCropYear` (field-history.ts:55-62, which has no external caller). A replay in the same field-year is blocked, but a duplicate crop-year row across years is structurally possible. No runtime replay was probed.

**Exact fix:** Route cover-mix termination through `field-history.ts#withFieldHistoryOncePerCropYear` and key the credit watermark to the same `(cropId, yearIndex, fieldId)` pair in `crop-operations.ts#applyCoverTermination`.

**Regression scenarios:**

- Positive: Two termination completions in one field-year leave one history row and one 5,000¢/ac posting.
- Negative: A genuine new-season cover_mix still posts exactly one credit.

## CM-04 — Unsellable cover_mix is still listed on two market channels

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** `cover_mix` is listed in the `spot_elevator` channel (markets.json:8-24) and in `direct_csa` (:66-88) even though the crop has null base price and null yield and `harvestToInventory` throws `UNSELLABLE_CROP` for `cover_crop` handling (harvest.ts:548-555). `marketPrice` returns 0 when no profile exists (markets.ts:537-539), so no cash can mint, but the advertised outlet surface invites a doomed sale. Source-verified.

**Exact fix:** Remove `cover_mix` from sellable channel `crop_ids`, or add an explicit `UNSELLABLE_CROP` refusal keyed on null base price in every channel tool.

**Regression scenarios:**

- Positive: No channel advertises a sale for cover_mix; termination is the only closing action.
- Negative: A caller attempting to sell a forged cover_crop lot is refused with a specific non-destructive code.

## Now-fixed items (removed from the current finding count)

- The 5,000¢/ac service credit has live cash/NAV producers: `COVER_MIX_SERVICE_CREDIT_CENTS_AC` (crop-operations.ts:1035), one posting per field-year (:1142-1175), `soilServiceCreditCents` (scoring.ts:875) and NAV/scoring consumption (:998) — source-verified.
- No saleable grain lot is minted for `cover_crop`: `harvest.ts#harvestToInventory` throws `UNSELLABLE_CROP` for cover_crop/null base price (:548-555); cover_mix has null yield and null price — source-verified.
- The 38 lb/ac N credit is biomass-scaled (crop-operations.ts:1109-1127), +2% quality (crop-quality.ts:606-611) and -0.05 weed pressure (:1395-1406) are live; three species population rows load (seed-populations.ts:74-76) — source-verified.
- Only cover_mix carries `interseed_allowed: true` in the catalog (cover_mix.json); INTERSEED uniqueness claim holds — source-verified.
