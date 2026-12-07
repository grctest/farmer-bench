# Stage 2 — Cold uplift

Do `RUMINANT_COLD_UPLIFT` and `MONOGASTRIC_COLD_UPLIFT` raise per-species demand under freezing weather?

## What works

- Constants are published in `src/farmbench/engine/grazing.ts:116-118` (ruminant 0.12, monogastric 0.2).
- `winterRationForHousing` (`grazing.ts:547-590`) applies the uplift to hay and silage when `tMinC < 0`, and computes frozen-water fraction plus ice-breaking hours from the housing/heated state.
- The night tick applies cold uplift to feed need in two ways (`src/farmbench/engine/livestock-tick.ts:1333-1392`): winter stored ration (uplift already embedded in `hayKgPerHeadDay`/`silageKgPerHeadDay`), or, when no stored ration exists, `baselineNeedPerHead * (1 + uplift)` for the species.

## What is broken or missing

- **Uplift is gated to the non-growing season.** The whole block runs only when `winterActive` (`livestock-tick.ts:1328-1336`, `isPastureGrowingSeason`), so a freezing snap in spring or autumn gets the thermal-band cold penalty but no feed uplift. A cold night is a cold night; gating the ration response on the calendar rather than temperature is inconsistent with the thermal model.
- Two uplift paths use different bases (stored ration kg vs baseline need kg); they agree in intent but are not pinned by a shared helper, so a species present in `WINTER_HAY_KG` but not in the ruminant list can get different treatment.
- Uplift is applied per herd, not per head after mortality; the code uses `headAfterFox` for the shortfall but `baselineNeedPerHead` otherwise, which is fine but easy to misread.

## Evidence

- `src/farmbench/engine/grazing.ts:116`, `:547`
- `src/farmbench/engine/livestock-tick.ts:1328`, `:1381-1390`
