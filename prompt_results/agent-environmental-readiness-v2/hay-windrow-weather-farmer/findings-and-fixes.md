# Findings and fixes — hay-windrow-weather farmer (current-source re-run)

Severity-ranked, source-first. The cut/cure/bale loop was verified against current source, not a prior folder. Evidence: **[source-verified]**.

## Medium — exposed crop ids narrower than cuttable stands [source-verified]

`forage.ts#FORAGE_COMPATIBLE_STANDS:91-96` accepts `clover`, `vetch`, `cereal_rye` (and `cover_mix`), but `FORAGE_CROPS:51-74` defines only `alfalfa` and `cover_mix`, and the tool validates with `isForageCropId` (`tools/registry-work-order-forage.ts:56`). Such a stand can be completed by the engine (`cutForage`, `:319`) but cannot be scheduled through the public surface. The source comment now explains the restriction (only plantable ids), but the seam remains.
**Fix:** add the compatible stand ids to `FORAGE_CROPS` with catalog-derived bands, or validate against `FORAGE_COMPATIBLE_STANDS` in the tool.

## Medium — no dedicated forage counterfactual [source-verified]

Neither the published environmental lenses nor the v6 persona specs in `runner/lifecycle-drivers-environmental.ts` include `hay-windrow-weather-farmer`; the only forage lens is `58-forage-seed-byproduct-farmer` (`:1429`). There is no paired dry-cut/wet-cut NAV or feed evidence.
**Fix:** add a `lotLens` or scripted lane on hay lot value/feed cover with fixed-seed weather arms.

## Low — cut moisture band is provisional for cover_mix [source-verified]

`FORAGE_CROPS#cover_mix:71-75` uses hard-coded bands and the `cutForage` sensitivity `68 + (RH−70)×0.25` (`:354-356`) is an `estimate`/`low` figure, not catalog-derived (the comment flags M2-14/M2-20).
**Fix:** source the baseline/sensitivity from `catalog/data/grain-handling.json` where a profile exists.

## Low — over-dry hay not docked at baling [source-verified]

`baleForage:675-676` discounts only above-band moisture (`moistureFactor = 0.75` when above safe max); below-band hay gets factor 1, so over-drying below the band is free.
**Fix:** add a below-band over-dry factor.

## Low — combustion risk opaque in status [source-verified]

`manage_forage status` shows `combustionRiskPct` (`tools/registry-work-order-forage.ts:150-159`) but not the expected nightly loss, so the agent cannot price holding a wet bale against the capped combustion settlement.
**Fix:** add `expectedNightlyCombustionLossKg` to per-lot status.

## Non-findings (verified working)

Weather-derived cut moisture (`#cutForage`), real Night cure with rain/heat (`#advanceCuring` via `labor-system.ts`), state-derived storage spoilage and capped combustion with ledger settlement (`#advanceForageNight:408`), the wet-hay/severe-moisture refusal, capacity gate, canonical provenance `hay` lot and bounded `qualityFactor` (`#baleForage`), alerts (`#forageAlerts:1126`) and the exposed `manage_forage` tool are all live. Forged moisture/quality labels cannot enter these paths. **[source-verified]**

## Previously reported, now resolved

None — all five formal findings still reproduce against current source.

## Fix order

Tool/engine crop-id seam → forage counterfactual → catalog-derived cover_mix band → over-dry factor → combustion loss in status.
