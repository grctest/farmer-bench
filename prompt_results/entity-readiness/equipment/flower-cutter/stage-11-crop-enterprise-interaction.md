# Stage 11 — Interaction with the crop and enterprise served (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `start_work_order`/`harvest_field` on a flower stand; storage `hold_flowers`; florist/cull sale channels. |
| Engine | `flowerHarvestReady` requires `flowering` stage, a catalog cut window and remaining cuts (`flower-contract.ts:113-145`); `createFlowerCuttingState` / `flowerCutCycleForYear` persist cut counters (`crop-completion.ts:1042,2784`); `evaluateFlowerQuality` grades from persisted stand health, with grade haircuts from `GRADE_DISCOUNTS` (`flower-quality.ts`, `grade-discounts.ts`); `advanceFlowerQuality` decays vase life Nightly. |
| Scheduler/Night | Completion re-checks the cut gate; a non-final cut resets the stand to `planted` with quality restored and increments `cutsThisYear`; a final cut clears the stand and writes field history (`lat.md/flowers.md:19-27`). |
| State/invariants | Bunches are integer lots with flower grade; bushel harvest logs stay zero for flower lots. |
| Observation/alert | `buildObservation` publishes bloom window/rain/per-cut labour prerequisites; cut-window warning helper `outsideCatalogWindowWarning` (`tools/work-order-planning.ts`). |
| Ledger/NAV | Cut lots settle through florist/cull channels with caller prices ignored (`market-channels.ts`); growing-flower value multiplies by remaining cuts (`crop-valuation.ts#growingCropValueCents`). |
| Symbols | `flower-contract.ts#flowerHarvestReady`; `crop-completion.ts#applyCropWorkOrderCompletion` (flower branches); `flower-quality.ts#evaluateFlowerQuality`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` book the cut, grade and stem lot | source-verified | Flower branches in `crop-completion.ts`; `applyFieldOperationCompletion` handles non-flower field effects (`crop-operations.ts:1203+`). |
| Grade effect survives `runTick` into sale settlement | source-verified | Flower grade stamped on lots; canonical `GRADE_DISCOUNTS` used by sale paths (`market-sale-paths.ts`). |
| Cutting outside two-crop scope or after quality window consequential | source-verified | `isFlowerCropId` rejects oilseed `sunflower`; `flowerHarvestReady` rechecked at completion. |

**No finding at this stage.** **Regressions:** positive — a timely cut books a graded bunch lot and survives Night decay; negative — a post-window cut is refused with no grade or cash mutation.
