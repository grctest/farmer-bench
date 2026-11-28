# Stage 8 — Settlement and evidence — limit-order-price-provenance farmer

**Status: Real fill cash in code; published proof is a spot-price proxy.**

## What works
- Limit fills post real cash through `sellSpotLot` on the live nightly path; live base prices carry catalog provenance. (**source-verified**)
- Committed artifact: lens row `limit-order-price-provenance-farmer` seed 3 `deltaCents:16949, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('limit-order-price-provenance-farmer','market.corn price',530,300,['provenance-checked','unverified-limit'])` + `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1095-1101`): it never places a limit order, reaches the Night fill, or reads provenance, and publishes no `proxy` flag. A notice-only engine passes. (**source-verified** + **committed-artifact**)
- No fresh dispatcher season probe this sweep (no bun). (**boundary**)

## Fix
- Add a limit-led paired counterfactual on a profitable seed that places a limit order below/above the close, runs the Night fill, and contrasts cash with an unfilled control; flag proxy lanes and regenerate the artifact.

## Evidence
- `engine/market-system.ts#settleLimitOrdersNight` (caller `#createMarketSystem` at `:329`); `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens` at `:1095`; artifact row.
- Design anchors: `lat.md/catalog-domains.md`, `lat.md/validity.md`, `lat.md/events-markets.md`.
