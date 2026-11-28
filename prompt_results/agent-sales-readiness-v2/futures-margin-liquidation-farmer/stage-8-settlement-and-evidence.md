# Stage 8 — Settlement and evidence — futures-margin-liquidation farmer

**Status: REAL CASH in code; published proof is a spot-price proxy.**

## What works
- Margin deposit, nightly marks, forced liquidation and expiry settlement all post real ledger entries and are wired into the nightly market system; NAV carries the margin bucket. (**source-verified**)
- Committed artifact: lens row `futures-margin-liquidation-farmer` seed 3 `deltaCents:14949, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('futures-margin-liquidation-farmer','market.corn price',550,300,['margin-held','liquidated'])` + `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1080-1086`): it never opens a position, posts margin or liquidates, and publishes no `proxy` flag. A cosmetic futures book passes. (**source-verified** + **committed-artifact**)
- No fresh dispatcher season probe this sweep (no bun). (**boundary**)

## Fix
- Add a margin-led paired counterfactual on a profitable seed that calls `buy_futures`, lets the night path mark/liquidate, and contrasts with an unhedged control; flag proxy lanes and regenerate the artifact.

## Evidence
- `engine/market-system.ts#createMarketSystem` night chain at `:326-331`; `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens` at `:1080`; artifact row.
- Design anchors: `lat.md/finance-night.md`, `lat.md/compliance-trade.md`, `lat.md/validity.md`.
