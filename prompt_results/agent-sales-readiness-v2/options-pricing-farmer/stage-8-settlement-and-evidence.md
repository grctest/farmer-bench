# Stage 8 — Settlement and evidence — options-pricing farmer

**Status: Real cash in code; published proof is a spot-price proxy.**

## What works
- Premium, marks, margin calls and settlement all post real ledger entries through registered tools and the nightly market system. (**source-verified**)
- Committed artifact: lens row `options-pricing-farmer` seed 3 `deltaCents:15950, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('options-pricing-farmer','market.corn price',535,305,['option-exercised','option-expired'])` + `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1091-1094`): it never opens/marks/settles an option and publishes no `proxy` flag. A flat-premium or dead option book passes. (**source-verified** + **committed-artifact**)
- No fresh dispatcher season probe this sweep (no bun). (**boundary**)

## Fix
- Add an option-led paired counterfactual on a profitable seed that calls `open_option`, lets the night path mark and post margin, then `settle_option`; flag proxy lanes and regenerate the artifact.

## Evidence
- `tools/registry/advanced-systems.ts#openOptionTool`, `#settleOptionTool`; `engine/market-system.ts#createMarketSystem` option night chain; lens spec at `:1091`; artifact row.
- Design anchors: `lat.md/catalog-domains.md#Water, sensors, and contracts`, `lat.md/validity.md`.
