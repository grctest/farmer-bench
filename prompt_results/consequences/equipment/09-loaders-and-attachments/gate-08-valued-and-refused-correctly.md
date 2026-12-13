# Gate 8 - Valued and refused correctly

Loader/attachment sale, collateral and damaged output consume the same
condition, load and safety truth; no caller upgrade.

## Verified (source-verified)

- **Resale:** `withRecomputedResale` is the single condition/resale write;
  `resaleValueAtCondition`/`machineSaleQuoteCents` price a machine, auction
  commission 3% and transport 15,000c through `auctionSettlement`.
- **Collateral:** `lienSaleGuard`/`lienSaleStatusForLot` refuse a pledged machine
  until payoff/release.
- **Damaged output:** crop lots price persisted grade through
  `settledLotPriceCents`; a damaged attachment's lower condition lowers its
  resale but does not lower the load rating (ratings are catalog constants).
- **Refusal:** wrong attachment refused at configure/activation; no caller
  load override can raise `ratedLoadT`.

## Gaps

- Because overload/misuse never wear the machine, the resale value does not
  reflect misuse - the same condition truth is used, but the misuse never
  reaches it (F1).
- A damaged or contaminated attachment has no cleanout/refusal gate (F6).

## Verdict

Valuation is single-authority; the safety truth is not fully fed into it.
