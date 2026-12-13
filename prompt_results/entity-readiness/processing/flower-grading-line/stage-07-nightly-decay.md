# Stage 7 - Nightly decay and shelf life

**Prompt claim.** Verify `advanceProcessingNight` and `advanceStoredCropQuality`-equivalent logic advance batch shelf life and decay from persisted holding conditions, storing the result on the batch/finished-good lot. Confirm a cool, packed lot holds its grade while a warm lot slides to a lower grade and eventually cull, and that decay flows into the sale price through `settledLotPriceCents`.

**Stage verdict: Partial - decay is real, but three unconnected expiry clocks run in parallel.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Stored-crop decay at Night | `agronomy.ts:2148-2155` -> `crop-quality.ts#advanceStoredCropQuality` (`:1218-1320`) | source-verified | PASS |
| Uses persisted holding conditions | linked cooler `holdingTempC`/`holdingRhPct`, holding mode, `spoilageFactor` (`crop-quality.ts:1259-1290`) | source-verified | PASS |
| Warm lot slides down the ladder | `flower-quality.ts#advanceFlowerQuality` (`:153-207`) maps remaining life onto `GRADE_ORDER`; result persisted in `storageQuality.flowerQuality` and lot `grade` (`crop-quality.ts:1290-1320`) | source-verified | PASS |
| Eventually cull | `GRADE_ORDER[index] ?? 'cull'` (`flower-quality.ts:200-207`); `cull` at the bottom | source-verified | PASS |
| Cool/packed lot holds longer | cooler holding mode slows decay; `flowerCoolerSpoilageFactor` (`crop-quality.ts:1280-1290`) | source-verified | PASS |
| Decay flows into sale price | `persistedFlowerSaleGrade` -> `directEffectiveGrade` -> `settledLotPriceCents` (`market-channels.ts:148-196`) | source-verified | PASS |
| Graded-lot dated life | `advancePostharvestNight` at `labor-system.ts:547`; 7-day stamps (`postharvest.ts:590-593`, `:676-742`) | source-verified | PASS |
| Finished-batch shelf life | `advanceProcessingNight` at `labor-system.ts:546`; `value-added-processing.ts:1029-1138` | source-verified | PASS |
| The three clocks agree | vase life (flower quality), graded 7-day stamp and 10-day bouquet batch life are independent; a lot can be fresh by one and expired by another | source-verified | **FAIL - FG-08** |
| Expired graded lot unsaleable everywhere | blocked only at `sell_direct`/community; spot/elevator do not read the stamp (PH-01) | source-verified | **FAIL - FG-08** |
| Expiry notices | `advanceFlowerEnterpriseNight` notices (`flower-enterprise.ts:962-1017`); value-added notices (`value-added-processing.ts:1114-1136`) | source-verified | PASS |

## Trace

At Night three passes touch a flower lot. (1) `advanceStoredCropQuality` decays `storageQuality.flowerQuality` from persisted cooler conditions and rewrites grade/value; (2) `advancePostharvestNight` haircuts and stamps `gradedSpoiled` once the 7-day graded shelf life elapses; (3) `advanceProcessingNight` does the same for `processed_*` batches after their line shelf life. `advanceFlowerEnterpriseNight` only writes notices. Sale pricing reads the persisted florist grade, so decay reaches cash at direct outlets - but a lot whose graded stamp expired can still be sold at spot, and can still be fed to the bouquet line, because neither path reads the graded stamps.

## Findings

- FG-08 (Medium): parallel expiry clocks are not reconciled and the graded expiry is not enforced at every outlet/intake.
- FG-03 (High): expired graded flower lots are accepted by value-added processing.
