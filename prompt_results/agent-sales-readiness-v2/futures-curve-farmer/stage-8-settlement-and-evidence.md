# Stage 8 — Settlement and evidence — futures-curve farmer

**Status: Curve mechanic is real in code; published proof is a spot-price proxy.**

## What works
- Term-structure entry, expiry-aware marks and convergence settlement post real cash through the nightly market system. (**source-verified**)
- Committed artifact: lens row `futures-curve-farmer` seed 3 `deltaCents:14950, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('futures-curve-farmer','market.corn price',545,305,['contango','backwardation'])` + `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1087-1090`): it never reads `get_futures_curve`, opens a deferred position or rolls, and publishes no `proxy` flag. A spot-only engine passes. (**source-verified** + **committed-artifact**)
- No fresh dispatcher season probe this sweep (no bun). (**boundary**)

## Fix
- Add a curve-led paired counterfactual on a profitable seed that enters near vs deferred contracts with `buy_futures` and contrasts realized P&L; flag proxy lanes and regenerate the artifact.

## Evidence
- `engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`; `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens` at `:1087`; artifact row.
- Design anchors: `lat.md/marketing-channels.md#Contracts and futures`, `lat.md/catalog-domains.md#Operations catalogs`, `lat.md/validity.md`.
