# 11 — Resale, auction and NAV

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Resale prices from persisted condition and hours | `resaleValueAtCondition`; `realisticResaleValueCents` (condition once → hours/age wear → 0.75 haircut) | source-verified | PASS |
| 2 | Auction hammer uses persisted truth + noise | `auctionRealisedGrossCents` (`appraisalResaleCents` + ±10% `AUCTION_MARKET_NOISE_PCT`, capped at NAV × 1.1 by `machineryAuctionQuoteFor`) | source-verified | PASS |
| 3 | Commission 3% + 15000 transport | `auctionSettlement` (`AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000`) | source-verified | PASS |
| 4 | Age/hours depreciation with a floor | `appraisalResaleCents` (`wear = min(0.6, h/5000)`, `aging = min(0.4, age×0.05)`); legacy names `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4` retained | source-verified | PASS — single authority; the legacy constants no longer drive a second valuation |
| 5 | 7500 relist / failed-sale fee | `AUCTION_RELIST_COST_CENTS = 7_500`, posted once on failed reserve in `settle_machine_auction`; `relist_machine_auction` does not re-charge | source-verified | PASS |
| 6 | Every outlet consumes the same condition truth | `sell_machine` → `machineSaleQuoteCents`; `list_machine_auction` → `machineryAuctionQuoteFor` (same `appraisalResaleCents` authority) | source-verified | PASS |
| 7 | Leased kit cannot be sold/auctioned | `sell_machine`/`list_machine_auction` `LEASED_MACHINE` | source-verified | PASS |
| 8 | Cash and inventory post exactly once | `postLedgerEntry` / `postOnceKeyedLedgerEntry` in the settle/sell handlers; once keys | source-verified | PASS |
| 9 | Scoring counts asset or proceeds, never both | `collectRawSums` sums `resaleValueCents`; `sell_machine`/`settle_machine_auction` remove the machine when proceeds post; `scoreFarmRun` | source-verified | PASS |
| 10 | Lien / in-use gates on every outlet | `lienSaleGuard`, `boundMachineIds`, `herdsReferencingMachine` | source-verified | PASS |
| 11 | Failed reserve discloses next step | `MACHINE_AUCTION_UNSOLD` notice with `enablingTool: 'relist_machine_auction'` | source-verified | PASS |

## Trace

- **Public tools / actions / schemas.**
  - `sell_machine` (order 45, phase `M/A/E`, generated schema),
  - `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction`
    (45.7),
  - `get_machinery_status` (phase `*`) publishes `resaleValueCents`, `fullConditionValueCents`,
    `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears`.
- **Registration and availability predicate.** `machineryToolEntries` → `TOOL_REGISTRY`; phase gate
  only.
- **Handlers.** `sell_machine` invoke (`machinery.ts`), `auctionToolEntries`
  (`machinery-auction.ts`).
- **Engine mutation.** `sellMachine` removes the machine and detaches references from surviving
  machines; auction settle removes the machine via `sellMachine`; listings live in
  `state.machineAuctions[]`.
- **Scheduler / Night caller.** None — synchronous M/A/E actions. `closeMachineAuctionListings`
  runs at sale/removal.
- **Persisted state and invariants.** `state.machineAuctions[]` (status open/relisted/not_sold/
  sold), `state.ledger`, `state.finance.cashCents`; `assertStateInvariants` on the post-invoke
  state checks ledger↔cash parity.
- **Observation / alert.** `MACHINE_AUCTION_UNSOLD` notice; `get_machinery_status` sale quote
  fields; `get_machine_auction`-style reads through the auction state.
- **Ledger / NAV settlement.** `equipment` credit for book value, `cash` debit for net proceeds,
  `other_income` / `equipment_disposal_loss` for the gain/loss; commission and transport are netted
  from the hammer before the cash debit; failed-reserve fee posts `contractor_expense`/`cash`.
  `scoreFarmRun` reads cash + remaining machinery `resaleValueCents` — the machine is gone once
  proceeds post, so no double count.
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#resaleValueAtCondition`,
  `src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
  `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`,
  `src/farmbench/engine/machinery.ts#auctionSettlement`,
  `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`,
  `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Evidence class:** `source-verified`; the committed suite covers the leased-auction refusal
  (R-02/R-10/R-11) (`committed-artifact`).

## Findings raised

None. (Note: the 3% commission and 15000 transport are applied by `auctionSettlement`, not inside
`auctionRealisedGrossCents` itself; the audit treats that as the intended single-settlement
authority, not a drift.)
