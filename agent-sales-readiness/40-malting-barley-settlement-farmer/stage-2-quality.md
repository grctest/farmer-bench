# Stage 2 — Quality

The pivotal question is whether `maltingBarleyQuality` computes the spec from real crop state and whether the settlement path reads that same quality. **Partly.** The helper is live at harvest and folds N rate/timing, moisture, seed germination and stand quality into a grade and value factor, but the specialty claim path validates only protein, moisture and germination — it never reads the lot's `grade` or `cumulativeQuality`. A stressed, low-quality lot that still carries in-band protein can therefore be re-labelled `malting` and paid the contract premium by `settle_specialty_contract`, while `settle_elevator` would pay it as feed.

## What works

- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:665-703`) derives acceptance from four real inputs: protein 9–12.5%, moisture ≤13.5%, germination ≥95%, plus `cumulativeQuality >= 0.75`; it returns `grade: 'malting'|'feed'` and a bounded `valueFactor` (1.00–1.08 in spec, 0.65–0.8 out). [[lat.md/crops#Crop quality and rotation memory]]
- Harvest calls it only for barley with a recorded N program (`src/farmbench/engine/crop-completion.ts:916-943`): protein comes from `barleyProteinPctFromNitrogen` on `field.proteinInputs`, moisture from `harvestMoisturePct`, germination from the resolved seed lot (`:911-915`), and quality from `stand.cumulativeQuality`. [[lat.md/crops#Crop development]]
- The resulting `maltingFactor` multiplies `settledValueFactor` (`crop-completion.ts:1081-1089`) and the malting grade becomes the inventory lot's `grade` (`:1104-1115`); the value factor reaches `valueCentsPerUnit` (`:1116-1118`), which the engine sale price uses (`src/farmbench/engine/market-sale-paths.ts:139-183`).
- Over-feeding demonstrably fails spec: `tests/unit/engine/planting-establishment.test.ts:607-664` asserts a 40 lb/ac barley lot grades `malting` and a 220 lb/ac lot grades `feed` with higher protein and lower `valueCents`.

## What is broken or missing for an AI agent

- **F-01 — the claim bypasses the quality factor.** `maltingContractClaimStatus` reads only protein/moisture/germination (`specialty-contracts.ts:270-309`), and `settle_specialty_contract` feeds it `harvestReport.proteinPct`, `lot.moisturePct` and report/seed germination (`markets-specialty.ts:843-861`). `specsMet` never consults `lot.grade` or `cumulativeQuality` (`:862-863`), and the response reports `grade: specsMet ? 'malting' : 'feed'` (`:933`), overwriting the harvested grade. A lot graded `feed` because `cumulativeQuality < 0.75` can still attract the 150¢/bu premium.
- **F-02 — caller-declared spec is accepted without a harvest report.** When `report.proteinPct`/`lot.moisturePct`/germination are absent, the claim falls back to `input['proteinPct']`, `input['moisturePct']`, `input['germinationPct']` (`markets-specialty.ts:844-860`). `tests/unit/runner/protection-harvest-dispatcher.test.ts:593-628` stages a report-less lot, sends caller specs, and expects `OK` + `grade:'malting'`; `tests/unit/tools/wave-b-premiums.test.ts:176-219` does the same. Only when a real report exists are caller marks ignored (`tests/unit/engine/ip-identity-state-gates.test.ts:329-350`).
- Quality is not re-checked against the lot after storage: `advanceStoredCropQuality` may regrade lots nightly (`src/farmbench/engine/crop-quality.ts:410-456`, caller `src/farmbench/engine/agronomy.ts:1392-1395`), but the specialty claim still uses the original `harvestReport` values.

## How to fix

- In `settle_specialty_contract`, require `lot.grade === 'malting'` (or recompute `maltingBarleyQuality` from stored `cumulativeQuality` plus report spec) before setting `specsMet`; keep the harvested grade in the response instead of overwriting it.
- Reject claims with `MALTING_SPEC_REQUIRED` when the harvest report is missing protein, moisture or germination; do not accept caller-supplied spec values at all, and add them to `ignoredArgs`.
- Re-evaluate the malting grade after `advanceStoredCropQuality` and store the accepted flag/reason on the lot so both sale paths read one truth. Add a seeded test where a low-`cumulativeQuality`, in-protein barley lot settles as feed through both tools.

## Evidence

Source-verified: `crop-quality.ts:665-703,410-456`; `crop-completion.ts:911-943,1081-1118`; `specialty-contracts.ts:270-309`; `markets-specialty.ts:843-863,933`; `agronomy.ts:1392-1395`; `tests/unit/engine/planting-establishment.test.ts:607-664`; `tests/unit/runner/protection-harvest-dispatcher.test.ts:593-628`; `tests/unit/tools/wave-b-premiums.test.ts:176-219`; `tests/unit/engine/ip-identity-state-gates.test.ts:329-350`. No seeded malting cash-delta probe was available (folder README).
