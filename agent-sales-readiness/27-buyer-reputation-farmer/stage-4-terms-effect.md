# Stage 4 — Terms effect

The agent expects a better score to buy materially better contract terms. It does reach a real contract term, but only one narrow term: the shortfall buyback penalty. `reputationTermsMultiplier` is consumed in forward settlement, so it is not advisory — yet the effect is ±1.5¢/bu, no tool exposes it before signing, and the advertised 450 bps forward premium is not reputation-scaled at all.

## What works

- `reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:67-69`) is `0.9 + score/500`: 0.9 at score 0, exactly 1.0 at 50, 1.1 at 100. It is not a dead helper. Its only caller is `counterpartyReputationMultipliers` (`:103-113`), which bundles `{score, price, terms}` from persisted state. [[lat.md/community-welfare#Counterparty reputation]]
- The bundled `.terms` has a live production reader: `settleDueForwardContracts` computes `shortfallAdder = max(0, round(FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT × (2 − reputation.terms)))` at `src/farmbench/engine/marketing-contracts.ts:823-828`, then `penaltyCents = shortfallQuantity × buybackPrice` (`:829-833`) and posts a balanced `marketing` debit / `cash` credit ledger entry (`:834-859`). A higher reputation genuinely lowers the cash penalty when the farm falls short.
- Because `settleDueForwardContracts` runs on the market-system tick (`src/farmbench/engine/market-system.ts:184`, bound via `systems.ts:181` and `tick.ts:29`), the term effect settles automatically over the 365-day season without an extra agent action.

## What is broken or missing for an AI agent

- **It changes one penalty, not "terms" generally.** `reputationTermsMultiplier` never touches the contract's posted price (`marketing-contracts.ts:688-691` uses `.price` only), payment day, capacity, `MIN_PRICE_FEE_BPS` (`:43`) or the 450 bps `FORWARD_PREMIUM_BPS` (`:38`). The docs' "friendlier terms" (`reputation.ts:66`) overstates a single shortfall-price adjustment.
- **Effect size is negligible.** With `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`:40`), score 0 gives 16.5¢/bu, score 50 gives 15¢/bu and score 100 gives 13.5¢/bu — a 3¢/bu spread. It can never drive a profitability decision.
- **No tool surfaces terms before the agent signs.** `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:793,886-909`) returns contract ids and engine prices but no `termsMultiplier` or expected-shortfall-penalty preview; `get_contract_offers` exposes `forwardPriceCents` only (`registry/observe.ts:1351`). The agent must infer the effect from a raw score.
- **The multiplier is applied to the buyer's reputation, not the farm's.** `counterpartyReputationMultipliers(next, contract.buyer)` (`marketing-contracts.ts:687`) reads the counterparty record, so a farm that defaults on a buyer's contract still gets the buyer's (possibly docked) terms — the direction of the "trust" is semantically ambiguous given the module doc says the graph records what others remember about the farm (`reputation.ts:4-7`).

## How to fix

1. Surface `termsMultiplier` and a modeled shortfall penalty in `sign_marketing_contract` result data and in `buildObservation`'s reputation view before the agent commits.
2. Apply the terms multiplier to at least one more real term — e.g. scale `MIN_PRICE_FEE_BPS` or `capacityBu` — with a documented, bounded formula, and add a test that a score-100 buyer pays materially different total cash than a score-0 buyer on an identical shortfall.
3. Clarify the direction of trust: either key `counterpartyReputationMultipliers` on the farm's own standing with that buyer, or rename the graph to "our opinion of counterparty" and update `reputation.ts:4-7` accordingly.

## Evidence

Source-verified: `reputation.ts:4-7,66-69,103-113`; `marketing-contracts.ts:38,40,43,687-691,823-859`; `market-system.ts:184`; `systems.ts:181`; `tick.ts:29`; `markets.ts:793,886-909`; `registry/observe.ts:1351`. Runtime probe unavailable (canonical-JSON failure), see folder README.
