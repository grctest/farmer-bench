# Stage 6 — Rejection and risk

A failed residue test has real consequences (fine, violation, standing), and caller prices are rejected. But the rejection signal is keyed to lot metadata rather than chain-audit completeness, and the standing hit lands in a different store from the one used by several sale paths. No fixed-seed counterfactual can currently show a traced lot beating an untraced one.

## What works

- On a failed test, `sellLivestockProduct` posts `RESIDUE_TEST_FINE_CENTS` (30,000c) as a cash debit, calls `recordViolation(state, { kind: 'residue_test' })`, and subtracts 10 from `extendedSystems.marketSalePaths.counterpartyStanding['livestock_buyer']` (`food-safety.ts:89`; `registry-livestock-sales.ts:374-434`). [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- The result data reports `reason`, `riskPct`, `fineCents`, `testedLotId` via `traceabilityLotId` and the rejection code (`:432-436`), so an agent can learn from a failure.
- Caller-supplied prices cannot soften or inflate the settlement: `PRODUCT_PRICE_ARGS → INVALID_SALE` (`registry-livestock-sales.ts:133-142,215-227`), `sell_spot` price args → `INVALID_SALE` (`markets-tool-sell-spot.ts:132-144`).
- Successful sales call `recordSaleReputation` (`registry-livestock-sales.ts:922-926`; `reputation.ts:154-161`) and the engine posts a balanced cash/inventory ledger. [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- Rejection is driven by `traceabilityComplete(lot)` (lot metadata), so chain-audit completeness changes neither the probability nor the size of the loss. (F-01)
- Buyer standing is split: residue rejection writes `marketSalePaths.counterpartyStanding['livestock_buyer']`, while success writes `state.reputation.counterparties['processor'|'elevator']` (`reputation.ts:154-161`); honey uses `apiary[*].buyerStanding.band` via `buyerChannelGate` (`apiary-quality.ts:813-840`). A rejection may not degrade the score used by the next sale. (F-06)
- Residue draws are seeded by `productId:lotId` (`food-safety.ts:126-149`) and the test uses `lots[0]`, so no clean fixed-seed comparison exists in the committed baseline; the `mechanicScenarios` in `docs/reference/scripted-year-baseline.json:47-335` include spot and elevator sales but no livestock residue case. (F-05)
- There is no price premium for a clean chain: the rejected-sale downside exists, but the accepted-sale upside does not. (F-03)

## How to fix

1. Unify on one standing accessor keyed by buyer id, used by rejection, success and every sale quote.
2. Add an audit-derived price/premium on acceptance, not only a rejection penalty.
3. Publish a seed-1 `trace_vs_untrace` mechanic scenario with fixed lot/product/clock and report both cash outcomes and standing deltas.

## Evidence

`food-safety.ts:89,101-175`; `registry-livestock-sales.ts:362-434,922-926`; `reputation.ts:154-161`; `apiary-quality.ts:813-840`; `markets-tool-sell-spot.ts:132-144`; `docs/reference/scripted-year-baseline.json:47-335`. Probe unavailable (EIO).
