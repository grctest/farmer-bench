# Stage 4 - Harvest

Verdict: **Fully functional**.

Goal: harvest attaches blight/cure/sugar-beet quality, damage/rock ingestion, tare shrink, root units, grade and `storageQuality` to the exact harvested lot.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Harvest | `harvest_field` -> harvest work order; `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts`) mints the lot through `harvestToInventory` (`src/farmbench/engine/harvest.ts`) | source-verified |
| Potato quality | `potatoBlightQuality` and `potatoCureOutcome` (`crop-quality.ts`) - storability 0.45-0.95 and 5/8/14/21 curing days from soil temperature | source-verified |
| Sugar beet | `sugarBeetQuality` with `SUGAR_BEET_QUALITY_BANDS`, value factor 0.75-1.2 | source-verified |
| Damage/rock | `rockIngestionOutcome` (`harvest.ts`) posts damage and downtime; `harvestQualityOverlay` adds bounded bruise | source-verified |
| Tare shrink | sugar-beet tare band reduces payable; root clamp loss multiplier per condition | source-verified |
| Root units | cwt / short ton lots; `rootQuantityCwt` conversion | source-verified |
| Grade | `harvestGradeForCrop` / `harvestGrade` | source-verified |
| storageQuality | stamped on the lot at intake (storedYearIndex/storedDay added on store) | source-verified |
| Label gate | `harvestAllowed` refuses PHI/REI breach | source-verified |

## Gate Results

All applicable gates pass: quality is attached to the lot that settlement later reads, not to a parallel record.

No findings at this stage.
