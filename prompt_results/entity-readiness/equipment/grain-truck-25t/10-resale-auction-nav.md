# 10. Resale, auction and NAV value

## Scope

Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and
`relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`,
`auctionRealisedGrossCents` and `auctionSettlement`: 3% commission + 15,000¢ transport,
±10% noise, 7,500¢ relist, lien-release gate, NAV and single-posting with no caller price.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Direct sale | `sell_machine` (`machinery.ts:1503`) | ignores caller price keys (`ignoredArgs`); `leased`/`MACHINE_IN_USE`/`SALE_REQUIRES_LIEN_RELEASE` gates | `sellMachine` | asset removed; `cash`/`equipment`/`other_income`/`equipment_disposal_loss` entries | proceeds, `commissionCents`, `transportCents` | source-verified |
| Listing | `list_machine_auction` (`machinery-auction.ts:106`) | optional `reservePriceCents` | `auctionToolEntries` | appends listing | lien/cap/limit refusals | source-verified |
| Settlement | `settle_machine_auction` | reserve compared to gross hammer | handler | `cash`, asset removal, `equipment` credit | `MACHINE_AUCTION_SOLD`/`MACHINE_AUCTION_UNSOLD` | source-verified |
| Relist | `relist_machine_auction` | charges `AUCTION_RELIST_COST_CENTS = 7_500` | handler | re-opens listing, posts fee | `reserve_not_met` notice names relist | source-verified |
| Valuation | `resaleValueAtCondition`, `realisticResaleValueCents`, `machineSaleQuoteCents` | condition once, hours/age wear, 0.25 used haircut | tools | — | `saleQuoteCents` | source-verified |
| Auction basis | `auctionRealisedGrossCents` | `appraisalResaleCents` × `(1 + noise)`; `AUCTION_MARKET_NOISE_PCT = 0.1` | `machineryAuctionQuoteFor` | — | capped at `navMark × 1.1` | source-verified |
| Fees | `auctionSettlement` | `commission = round(gross × 0.03)`, `transport = 15_000`, `net = max(0, gross−comm−transport)` | tools | — | settlement | source-verified |
| NAV | `scoring.ts` machinery sum | `state.machinery.machines.reduce(resaleValueCents)` | `scoreFarmRun` | read-only | `nav.machinery`; liquidation 0.75 | source-verified |
| Starting value | `buildStartingState` | 2,200,000 anchor → full basis 3,666,667 → persisted mark 165,000 | `withRecomputedResale` | — | NAV | source-verified (finding F-GT-08) |

## Trace

- `sell_machine` prices `machineSaleQuoteCents(machine, state.clock)` =
  `realisticResaleValueCents`, nets 3% commission and 15,000¢ transport through
  `auctionSettlement`, computes book value, posts gain/loss, and removes the machine
  (`sellMachine`, which also detaches bindings and clears sprayer hygiene). Caller price keys
  are echoed as `ignoredArgs`.
- Auction listing/settlement uses the same valuation authority capped at `navMark × 1.1`; a
  reserve above the hammer yields `not_sold`, posts the 7,500¢ failed-sale fee once and
  returns `enablingTool: relist_machine_auction`. Leased machines are barred from sale and
  auction. Lien-guarded collateral returns `SALE_REQUIRES_LIEN_RELEASE`.
- NAV includes the machine's persisted `resaleValueCents`; the opening 2,200,000¢ anchor is
  consumed (through `fullConditionValueCents`). Because `realisticResaleValueCents` counts
  6,500 hours both as wear (0.6 cap) and as age (0.3), the persisted NAV mark opens at
  165,000¢, not 2,200,000¢ (finding F-GT-08).

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Fully functional** for sale/auction/relist/fees/lien/NAV wiring (source).
  One valuation inconsistency remains (F-GT-08).
- Finding: F-GT-08 (hours double-counted as age; NAV ≠ anchor).

