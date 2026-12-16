# Stage 2 — Cut window

Question: does the cut start derive moisture from seeded weather rather than a caller-declared quality label?

## What works

- **source-verified** the cut opens a windrow record with `moisturePct` derived from the standing crop and the seeded day's weather (`dailyWeather`) plus the crop profile's typical harvest moisture band (`FORAGE_CROPS[crop].typicalHarvestMoisturePct`), not from a caller-supplied quality string.
- **source-verified** `applyForageWorkOrderCompletion` (`forage.ts:1310`) is the completion seam for the cut/bale work orders created by `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, so the cut is a real scheduled operation.
- **source-verified** the windrow record is bounded per field (`existingFields.filter(status !== 'baled').length >= ...`) so cuts cannot pile up unbounded.

## Gaps

- The cut moisture band is per crop from the catalog, but only crops in `FORAGE_CROPS` are cuttable; the public forage product ids include more crops than that map (prompt: "cuttable stands are narrower than public forage crop ids").
- Rain on the cut day is only implicitly in the moisture start; there is no explicit "do not cut before rain" gate.

## Fix

- Extend `FORAGE_CROPS` to every crop with a forage handling profile, or refuse a forage order for an uncuttable crop with an enabling alternate (`graze_cover_crop`).
- Add a forecast-based cut warning when rain is expected within the curing window.
