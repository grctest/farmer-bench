# Stage 2 - Grade routing

- **Lens:** is the cull grade stamped by the harvest/cut path so a caller cannot re-label a lot as a sound bunch at sale time?
- **Fixed seed:** `--seed 1`
- **Probe command:** `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts` (scenario `sell_florist_c_honest` / `sell_florist_c_forged`) and `.../probes/flower-probe5.ts` (scenario `stale_sound_label_over_cull_snapshot`)
- **Observed ledger delta (seed 1):** honest florist_c sale `cash +24,650` (gross revenue `27,650` minus `3,000` labour), inventory `100 -> 50`; forged run with `priceCents: 999999, price: 999999, grade: 'florist_a'` gives the **same** `cash +24,650`, same NAV delta, same buyer standing and same inventory delta, with `ignoredArgs: ["priceCents","price","grade"]`.
- **Verdict:** `works` - with one latent grade-source seam.

## Intent in the docs

`lat.md/flowers.md#Quality, storage, and postharvest` says flower quality is derived once at harvest and decays monotonically, "a later sale cannot regrade a lot by caller label", and `FLOWER_GRADES` use the canonical `GRADE_DISCOUNTS` haircuts so an ungraded lot cannot settle at a grain default. `lat.md/crops.md#Harvest grading and settlement` says `harvestToInventory` is the single lot-mint choke point that stamps engine-derived identity onto the lot.

## What the code does

- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` re-checks the cut window at completion through `flowerStandHarvestReady` (lines 1402-1412), derives the grade via `harvestQualityOverlay` -> `flower-quality.ts#flowerHarvestGrade`, and mints the lot through `harvestToInventory` with `grade: quality.grade` (line 1600) and an ornamental `storageQuality` snapshot.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` is the Night decay writer for flower lots: it updates **both** `storageQuality.flowerQuality` (line 1359) and the lot `grade` (line 1352) from `flower-quality.ts#advanceFlowerQuality`.
- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` is the outlet reader. If the stamped `lot.grade` is a flower grade it wins; otherwise the snapshot; otherwise it floors to `cull`.
- `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade` uses that reader for eligibility, so a caller `grade` alias never enters (`ignoredArgs` at lines 924-932).

## Probe evidence

| Scenario | Input | Result |
|---|---|---|
| `sell_florist_c_honest` | florist_c lot, no grade/price args | `OK`, cash `+24,650`, inventory `100 -> 50` |
| `sell_florist_c_forged` | same lot + forged `grade=florist_a`, `priceCents=999999` | `OK`, cash `+24,650`, inventory `100 -> 50`, `ignoredArgs=[priceCents,price,grade]` |
| `stale_sound_label_over_cull_snapshot` | `lot.grade='florist_a'`, snapshot `grade='cull'` | `OK`, sold 50 bunches at 650c, cash `+29,500` |

## What works

- The grade is stamped at harvest from stand state and re-checked at completion; a caller cannot upgrade it.
- Night decay keeps the lot label and the quality snapshot monotonic and in step.
- An unknown or absent flower grade floors to `cull` at the outlet reader, which is the fail-closed direction.

## What is broken or missing

- **Grade-source asymmetry (latent).** `persistedFlowerSaleGrade` prefers the stamped `lot.grade` over the snapshot instead of taking the worst of the two (the canonical `grade-discounts.ts#worstGrade`). A lot whose snapshot says `cull` but whose stamp says `florist_a` sold at 650c/bunch and donated for +8 standing (probe above). No current writer produces that divergence - `advanceStoredCropQuality` writes both - but any future writer that touches only `flowerQuality` re-opens it. This is a `silent default` class seam.
- The harvest stamp is a bare string (`'cull'`) shared with livestock and produce grades; `flowerLotGrade` (`${cropId}:${grade}`) exists but has **zero callers**, so flower provenance is not carried in the grade label.

## Fixes

- In `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`, resolve `worstGrade([stamped, snapshot])` (floored to `cull`) instead of first-match preference.
- Add an invariant in `src/farmbench/engine/state/invariants-extra.ts` that a flower lot's stamped grade equals its snapshot grade (or is at least as bad).
- Either use `flowerLotGrade` at the harvest stamp or delete it.

## Symbols inspected

`src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` · `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` · `#evaluateFlowerQuality` · `#advanceFlowerQuality` · `#persistedFlowerSaleGrade` · `#flowerLotGrade` · `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` · `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` · `#flowerHarvestReady` · `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` · `#worstGrade` · `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`
