# Stage 8 — Settlement and evidence — advice-rumour-price-signal farmer

**Status: Advice bridge posts real cash; published proof is a spot-price proxy.**

## What works
- A fresh price signal shifts the `sell_spot` price by up to 1% and posts real ledger cash through the normal sale path; stale/unknown references are refused before any posting. (**source-verified**)
- Committed artifact: lens row `advice-rumour-price-signal-farmer` seed 3 `deltaCents:16452, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('advice-rumour-price-signal-farmer','market.corn price',525,310,['verified-signal','rumour'])` + `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1073-1079`): it never buys advice, stages a signal or emits a rumour, and publishes no `proxy` flag. A dead advice layer passes. (**source-verified** + **committed-artifact**)
- No fresh dispatcher season probe this sweep (no bun). (**boundary**)

## Fix
- Add an advice-led paired counterfactual on a profitable seed that stages a fresh price signal via `get_advice`, sells with `signalRef`, and contrasts with the unguided control; flag proxy lanes and regenerate the artifact.

## Evidence
- `tools/registry/info-advice.ts#infoAdviceToolEntries` → `engine/market-advice.ts#adviceSaleDecision` → `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; lens spec at `:1073`; artifact row.
