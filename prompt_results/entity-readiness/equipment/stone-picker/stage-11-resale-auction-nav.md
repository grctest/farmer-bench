# Stage 11: Resale, auction and NAV

Verdict: **Functional**, with finding **USED-BASIS** (used purchase basis, see stage 2).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `sell_machine` (`machinery.ts:1477-1560`), `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:30`, `:127`, `:351`). |
| Resale basis | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (`machinery.ts:541-553`) prices from `fullConditionValueCents` and the supplied condition; `#realisticResaleValueCents` (`machinery.ts:618-633`) adds hours/age depreciation and the 25% haircut, and returns 0 for leased kit. |
| Auction gross | `#auctionRealisedGrossCents` (`machinery.ts:2032-2088`): `book × condition/100 × 1/(1+hours/4000) × max(0.4, 1−0.04×years) × (1 ± 10% noise)` on the `machinery.auction` stream. |
| Commission/transport | `#auctionSettlement` (`machinery.ts:2183-2202`): 3% commission (`AUCTION_COMMISSION_RATE`) + 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`), net floored at 0. |
| Relist | `AUCTION_RELIST_COST_CENTS` 7,500 (`machinery.ts:1907`), posted when relisting a `not_sold` case. |
| Reserve | `#auctionMeetsReserve` (`machinery.ts:2091-2105`) and `#auctionHammerWithReserve` (`machinery.ts:2111-2128`). |
| Outcome gates | `sell_machine` refuses leased kit (`LEASED_MACHINE`), liened kit (`SALE_REQUIRES_LIEN_RELEASE`), and machines bound to a work order (`MACHINE_IN_USE`). |
| Ledger | `postLedgerEntry` books `cash` debit plus `equipment` credit and gain/loss legs; the settlement key guards a replayed sale. |
| NAV | `src/farmbench/engine/scoring.ts:814-815` sums `machine.resaleValueCents`; a sold machine is removed from `state.machinery.machines` in the same mutation, so asset and proceeds cannot both count. |
| Observation | `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents`. |
| Persisted state | `condition`, `engineHours`, `acquisitionYearIndex/Day`, `purchaseCostCents`, `fullConditionValueCents`. |
| Evidence class | source-verified. |

## Assessment

Every outlet reads persisted condition and hours: the private sale uses
`machineSaleQuoteCents` → `realisticResaleValueCents`; the auction applies the
same condition/hours/age curve with seeded noise and then the commission and
transport settlement; the relist fee only posts after a reserve failure.
Caller price labels are echoed in `ignoredArgs` and never used. A leased picker
cannot be sold, and a pledged one needs a lien release.

## Gap

The **USED-BASIS** finding from stage 2 is a purchase-side NAV problem: the used
picker costs 787,500¢ but books 326,250¢. The sale path then prices from that
same low basis, so buying used and immediately selling is a large loss (the
intended anti-flip property), but the entry price is not reconciled with the
appraisal basis.
