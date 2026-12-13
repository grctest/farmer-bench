# Stage 6 — Reputation link

Does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

**No for the standing band; yes for counterparty reputation, which is a different signal.**

## Reputation is live

`engine/reputation.ts#reputationPriceMultiplier(score)` returns `0.95 + score/1000`
(neutral 50 → 1.0, range 0.95-1.05; `reputation.ts:109-112`), and
`reputationTermsMultiplier` maps the same score to credit terms (`114-117`). Live callers:

- `engine/market-sale-paths.ts:621` multiplies a sale price by the counterparty multiplier;
- `engine/buyer-standing.ts:87`, `144-147` fold it (with the compliance factor) into buyer
  price/terms;
- `engine/elevator.ts:1321` applies the terms multiplier;
- `engine/credit.ts:779` inverts terms for borrowing cost.

Scores are earned through sales, defaults and violations and persisted per counterparty
(`reputation.ts#adjustReputation`, `#recordSaleReputation`, `#recordDefaultReputation`).

## Standing does not

`standingRating` (`engine/advisories.ts:38-51`) is a function of the farm's cash/debt/line.
It is not consulted by `reputationPriceMultiplier`, by buyer standing, by the elevator or by
credit pricing; its only consumers are `get_standing` and `advisorAdvice`
(`tools/registry/observe.ts:1419`, `tools/registry/info-advice.ts:378`). A change in the
band changes no price or term.

## Assessment

The prompt's "reputation link" is satisfied by the counterparty-reputation system, but that
system is independent of the advisor standing band. If the intent is that advisor standing
should price trust, it needs its own persisted, earned score and a live consumer; today the
two concepts are conflated.

**Runtime not re-probed.**
