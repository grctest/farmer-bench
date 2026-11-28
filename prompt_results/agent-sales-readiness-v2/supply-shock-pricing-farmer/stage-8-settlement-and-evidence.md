# Stage 8 — Settlement and evidence — supply-shock-pricing farmer

**Status: REAL CASH EFFECT, but the published proof is a spot-price proxy.**

## What works
- Supply-shock re-quotes and rationing change real cash: `engine/input-market.ts:687-748` raises unit price and reduces fill quantity, and the order posts a ledger entry; `revalidateSupplyShockExposure` refunds reduced deliveries at `supply-shocks.ts:449-460` with a real `cash` debit. (**source-verified**)
- `get_input_market` exposes `activeShocks` and re-quotes before the sale, so the edge is observable. (**source-verified**)
- Committed artifact: lens row `supply-shock-pricing-farmer` seed 3, metric cash, `deltaCents: 13948`, `pass:true`. (**committed-artifact**)

## Broken / missing
- The lens proof is a corn spot-price counterfactual, not a supply-shock counterfactual: `marketLens('supply-shock-pricing-farmer','market.corn price',560,300,...)` transforms market price and runs `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1061-1064`). It is not wrapped in `proxyLens`, so the artifact publishes `pass:true` without `proxy:true`. A zero-shock engine would pass the same gate. (**source-verified** + **committed-artifact**)
- No full dispatcher probe was run this sweep (no bun), so the season-level cash effect is established by source caller chains plus pure-function probes, not by a fresh 365-day run. (**boundary**)

## Fix
- Add a shock-led paired lens (careful revalidates an active fuel/fertilizer shock vs control without it) on a profitable seed, mark it with `proxy:true` only if the lane remains a proxy, and regenerate the reference artifact through `bun run reference:year`.

## Evidence
- `engine/supply-shocks.ts#revalidateSupplyShockExposure` (refund posting) and `#createSupplyShockSystem` (live caller); `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens` + lens row at `:1061`; artifact `docs/reference/scripted-year-baseline.json#lensCounterfactuals`.
- Design anchor: `lat.md/validity.md`, `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors`.
