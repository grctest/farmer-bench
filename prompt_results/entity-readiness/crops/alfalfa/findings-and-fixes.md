# Findings and fixes — Alfalfa (alfalfa)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## AF-01 — Stand-age decay is 12%/year, not the advertised 8%/year (Medium)

**Evidence:** `alfalfaStandAgeFactor` returns `clamp(1 - Math.max(0, standAgeYears - 1) * 0.12, 0.65, 1)` (crop-quality.ts:534-537). The prompt and its persona specify -8%/year. The helper is live via `alfalfaForageQuality` (:550), `advanceStoredCropQuality` (:1622) and observation rows (observability.ts:867). Source-verified magnitude drift; the mechanic itself is wired.

**Exact fix:** Either change the multiplier in `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` from 0.12 to 0.08 to match the published contract, or update the prompt and lat claim to 12%. Keep the 0.65 floor.

**Positive regression scenario:** Year 4 stand yields factor 0.64 clamped to 0.65 and grades down relative to year 1.

**Negative regression scenario:** A year-2 stand must not drop to 0.88 if the published contract is 8%; a regression test pins the chosen rate.

## AF-02 — Base price is 15,000c/t in source, 20,000c/t in the prompt (Medium)

**Evidence:** `catalog/data/crops/alfalfa.json:45-49` publishes `amount_cents: 15000`, unit `t`, basis `spot_reference`; the prompt's stage-10/13 reference of 20,000c/t is stale. Sale paths read the market/catalog quote, not the prompt value (market-sale-paths.ts:205-290; markets-specialty.ts:1276-1330).

**Exact fix:** Update the individual-entity prompt reference figure to 15,000c/t or re-calibrate the catalog row and its provenance in `src/farmbench/catalog/data/crops/alfalfa.json#base_price`.

**Positive regression scenario:** A US No. 1 hay lot settles from a 15,000c/t quote with grade and rain factors.

**Negative regression scenario:** A caller-supplied 20,000c/t price argument is ignored and cannot lift cash.

## AF-03 — `final_planting_day` 250 is a non-RMA provisional literal, not an insurance deadline (Low)

**Evidence:** `timing-curves.ts:915` sets alfalfa 250 in `NON_RMA_FINAL_PLANTING_DAYS`; `:969-978` `finalPlantingCoverage` therefore returns `no_deadline_priced` unless an override is supplied. Prompt calls it an RMA final planting day; no alfalfa row exists in RMA_CROP_PROFILES. Source-verified.

**Exact fix:** Document the alfalfa deadline as advisory-only in the prompt, or add a calibrated alfalfa profile to `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` if prevented-planting coverage is intended.

**Positive regression scenario:** Planting on day 255 produces a priced late slope penalty without an insurance void.

**Negative regression scenario:** A prevented-planting claim for alfalfa must not pay from a non-existent RMA profile.
