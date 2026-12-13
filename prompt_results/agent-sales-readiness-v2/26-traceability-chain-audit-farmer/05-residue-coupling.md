# Stage 5 - Residue coupling

Question: call `residueTestOutcome` through the public sale surface; does lineage affect the outcome?

## Evidence chain

- `src/farmbench/engine/food-safety.ts#residueTestOutcome` (`food-safety.ts:200-269`): residue risk is 0.65 with an active withdrawal and 0 otherwise; foreign-matter risk is 0.2 when `traceable === false` and 0 otherwise (`:221-227`). Two seeded draws on stable coordinates keyed by product and lot id (`:228-243`).
- Sale-side callers pass `traceable: traceabilityComplete(lot)`:
  - `residueTestAcrossLots` (`food-safety.ts:301-352`, used at `:330`);
  - `lotConsumptionBlock` (`food-safety.ts:875-893`);
  - the residue lab tool (`tools/registry/food-safety-residue-lab.ts:128-134`).
- Public surfaces that reach it: `sell_spot` product path (`markets-tool-sell-spot.ts:417-426`), forage (`markets.ts:737-745`), direct channel (`market-channels.ts:893-900`), donation (`community.ts:1462`), livestock product sale (`registry-livestock-sales.ts:767-782`), and the lab tool (`test_residue`/similar).

## What works

Lineage does affect the outcome: an untraceable lot carries a 20% foreign-matter failure chance that a traceable lot does not. With a fixed seed the draw is stable per lot, so the same lot is not re-rolled on every attempt.

## What is broken or missing

- **Lineage only affects the foreign-matter branch, never the residue branch.** A withdrawal-driven failure (0.65) is identical for traceable and untraceable lots; lineage cannot reduce that risk.
- The foreign-matter draw is only consulted when the residue draw misses (`:244-261`), so lineage's effect is conditional and not additive.
- For grain crops `residueTestRequired` is false, so the draw never runs and lineage has no effect at all.
- The residue lab tool charges a fee and persists the result even when the failure was caused solely by missing lineage (see stage 7).

## Agent impact

An agent can reduce foreign-matter rejection risk by making a lot traceable before testing, but cannot affect residue risk, and sees no lineage effect on grain.

## Fix

Publish the lineage term in the response (`riskPct` currently reports only residue risk, `food-safety.ts:262-268`): add `foreignMatterRiskPct` and `traceable`. Consider whether a traceable lot should also mitigate residue risk through source-herd scoping (`lotWithdrawalProbe` already scopes tests to a lot's herd, `food-safety.ts`).
