# Findings and fixes — hay-windrow-weather farmer

Severity-ranked, source-first. The cut/cure/bale loop was verified against current source, not a prior folder.

## Medium — exposed crop ids narrower than cuttable stands

`engine/forage.ts#FORAGE_COMPATIBLE_STANDS:85-91` accepts `clover`, `vetch`, `cereal_rye` (and `cover_mix`), but `FORAGE_CROPS:51-74` defines only `alfalfa` and `cover_mix`, and the tool validates with `isForageCropId` (`tools/registry-work-order-forage.ts:56`). A clover/vetch/rye stand cannot be scheduled for cutting through the public surface even though the engine can complete it.
**Fix:** add the compatible stand ids to `FORAGE_CROPS` with catalog-derived bands or validate against `FORAGE_COMPATIBLE_STANDS` in the tool.

## Medium — no dedicated forage counterfactual

Neither the 120 published environmental lenses nor the 14 v6 persona specs in `runner/lifecycle-drivers-environmental.ts` include `hay-windrow-weather-farmer`, so there is no paired dry-cut/wet-cut NAV or feed evidence.
**Fix:** add a `lotLens` or scripted lane on hay lot value/feed cover with fixed-seed weather arms.

## Low — cut moisture band is provisional for cover_mix

`FORAGE_CROPS#cover_mix` uses hard-coded bands and the `cutForage` sensitivity `68 + (RH−70)×0.25` (`engine/forage.ts:354-356`) is provisional, not catalog-derived.
**Fix:** source the baseline/sensitivity from `catalog/data/grain-handling.json` where a profile exists.

## Low — over-dry hay not docked at baling

`baleForage:694-696` discounts only above-band moisture (`moistureFactor = 0.75` when above safe max); hay below the band minimum gets factor 1.
**Fix:** add a below-band over-dry factor.

## Low — combustion risk opaque in status

`manage_forage status` shows `combustionRiskPct` but not the expected nightly loss; the agent cannot price the risk of holding a wet bale.
**Fix:** add `expectedNightlyCombustionLossKg` to per-lot status (`tools/registry-work-order-forage.ts:150-159`).

## Non-findings (verified working)

Weather-derived cut moisture (`#cutForage`), real Night cure with rain/heat (`#advanceCuring` via `labor-system.ts:693`), state-derived storage spoilage and capped combustion with ledger settlement (`#advanceForageNight`), the wet-hay/severe-moisture refusal, capacity gate, canonical provenance `hay` lot and bounded `qualityFactor` (`#baleForage`), alerts (`#forageAlerts`), and the exposed `manage_forage` tool (`#forageToolEntries`) are all live and functional. Forged moisture/quality labels cannot enter these paths.
