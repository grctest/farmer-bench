# Stage 8 — Settlement and evidence

Real sales settle cash, receivables, ledger and reputation at engine-derived prices, and the committed artifact proves several sale mechanics on seed 1. But there is no evidence that forced-liquidation haircuts ever post cash or that a book bucket agrees with realized proceeds, because the terminal payout seam is unwired and no counterfactual exists.

## What works

- `sell_spot` rejects caller prices (`tools/registry/markets-tool-sell-spot.ts:132-144`), prices from `counterpartySalePriceCents` + `settledLotPriceCents` (`:151-162,398-431`) and settles the graded lot through `sellSpotLot` (`:476-496`) with friction posted to cash (`:504-536`). [[lat.md/events-markets#Markets and prices]]
- `sellSpotLot` (`engine/markets.ts:567-750`) consumes inventory, posts balanced ledger entries and recomputes cash from the ledger; `computeNav` folds that cash into NAV (`scoring.ts:371-546`). [[lat.md/finance#Ledger]]
- `docs/reference/scripted-year-baseline.json:14-44` records a completed year (seed 1 −470,673c, seeds 2/3 +883,993c / +1,511,275c); `:47-335` records `sell_spot`, `settle_elevator`, `settle_ecosystem_credits` and other sale mechanics with `OK` codes and positive `targetValueFlowCents`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `scripts/check-reference-year.ts` checks NAVs, lot counts, hashes and profitability flags against a fresh run.

## What is broken or missing for an AI agent

- No mechanic scenario exercises `terminalSettlementPayout`, forced-liquidation cash or a book-to-realized reconciliation. (F-02, F-03)
- The scripted driver's grain sale uses `sell_spot`; it does not liquidate the whole book, so terminal NAV remains a mark rather than realized proceeds. (F-02)
- `README.md:3` and `lat.md/validity-evidence.md:11` quote profits that disagree with the committed JSON. (F-08)
- Fixed-seed probe unavailable (EIO); no runtime cash/NAV delta observed. (F-07)

## How to fix

1. Add a `forced_liquidation_year` scenario that drives the terminal payout path and publishes `payoutCents`, haircut deltas and ledger balance.
2. Add a `nav_realization_report` to the attempt manifest comparing each book bucket with its realized cash.
3. Re-pin the profitability prose and re-run the seed-1 probe on a stable filesystem.

## Evidence

`markets-tool-sell-spot.ts:132-144,151-162,398-496,504-536`; `engine/markets.ts:567-750`; `scoring.ts:371-546,1053-1110`; `docs/reference/scripted-year-baseline.json:14-44,47-335`; `README.md:3`; `lat.md/validity-evidence.md:11`. Probe unavailable (EIO on `report.ts`/`smoke.ts`).
