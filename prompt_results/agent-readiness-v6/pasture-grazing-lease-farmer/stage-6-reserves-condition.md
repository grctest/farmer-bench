# Stage 6 — Reserves and condition

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does grazed feed reach feed sufficiency, reserve cover, condition and milk/wool/meat outcomes, with a winter stored-forage fallback and no double counting of pasture intake?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` (pasture feed kg/head), `#herdSufficiency` (238; combines feed and drinkable water), `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` (272), `#allocateSequentialShares`, `#conditionDrift` (136) |
| Production | `src/farmbench/engine/livestock.ts#updateLivestock` scales product output once by the lower sufficiency, so pasture counts toward production without a second multiplier
| Winter | `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve` covers only the ration remaining after pasture and reserves; unconsumed top-ups stay in reserve; only consumed stored-feed value is charged
| Persisted state | field forage, reserves, condition, products
| Ledger/NAV | consumed feed value; product inventory
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
