# Stage 8 — Settlement and evidence — macro-coupling farmer

**Status: REAL CASH via the order path; published proof is a spot-price proxy.**

## What works
- The macro-adjusted unit price feeds `grossCostCents` and a real ledger posting in the input-order path (`engine/input-market.ts:739-748` onward), so beta pass-through changes cash. (**source-verified**)
- Evening close is real and idempotent (`engine/markets.ts#stepMarketPrices`), and `commodityReferenceMovePct` reads it. (**source-verified**)
- Committed artifact: lens row `macro-coupling-farmer` seed 3 `deltaCents:14952, pass:true`. (**committed-artifact**)

## Broken / missing
- The lens is `marketLens('macro-coupling-farmer','market.corn price',540,310,...)` → `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1065-1068`); it never varies a beta or an input quote and publishes no `proxy` flag. A zero-beta engine passes. (**source-verified** + **committed-artifact**)
- No fresh full-season dispatcher probe this sweep (no bun); cash effect is established by source caller chains plus pure-function probes. (**boundary**)

## Fix
- Add a paired beta-led counterfactual (careful commodity move vs control) on a profitable seed that actually buys an indexed input; flag proxy lanes and regenerate the artifact.

## Evidence
- `engine/input-market.ts` order path (macro adjustment + ledger), `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens` at `:1065`, `docs/reference/scripted-year-baseline.json#lensCounterfactuals`.
- Design anchor: `lat.md/validity.md` (probe-backed pass-through), `lat.md/enterprise-economics.md`.
