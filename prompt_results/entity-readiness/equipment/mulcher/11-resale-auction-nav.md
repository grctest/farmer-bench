# 11 — Resale, auction and NAV

## Scope

Verify `resaleValueAtCondition` and `auctionRealisedGrossCents` consume persisted condition,
hours and fees; the 3% + 15,000 c transport, 4%/yr depreciation with 0.4 floor, ±10% noise
and 7,500 c relist; that private sale, auction settlement and relist consume the same
condition truth; and that NAV counts either the asset or the proceeds, never both.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition | Pass | source-verified | `engine/machinery.ts:493–506` (condition once against full-condition basis) |
| Hours/age depreciation + 25% use haircut | Pass | source-verified | `realisticResaleValueCents` (`machinery.ts:569–581`) and `appraisalResaleCents` (`transaction-friction.ts:122–137`, wear `min(0.6, h/5000)`, aging `min(0.4, yr×0.05)`) |
| Auction gross from book × condition × hours × age + ±10% noise | Pass | source-verified | `auctionRealisedGrossCents` `machinery.ts:2058–2120`; `AUCTION_MARKET_NOISE_PCT = 0.1` (`machinery.ts:1901`) |
| Auction capped at NAV mark × 1.1 (no liquidation pump) | Pass | source-verified | `machineryAuctionQuoteFor` (`tools/registry/machinery-auction.ts:50–80`) |
| 3% commission + 15,000 c transport | Pass | source-verified | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000` (`machinery.ts:1895–1898`); `auctionSettlement` (`machinery.ts:2218–2238`) |
| Relist 7,500 c, failed reserve fee posted once | Pass | source-verified | `AUCTION_RELIST_COST_CENTS = 7_500` (`machinery.ts:1904`); failed-sale once key `auction-failed-fee:<id>` (`machinery-auction.ts:355–395`) |
| Relist reopens the listing without a second fee | Pass | source-verified | `relist_machine_auction` `machinery-auction.ts:562+`; resets `status` to `open` and refuses closed/sold |
| Private sale consumes the same condition truth | Pass | source-verified | `sell_machine` uses `machineSaleQuoteCents(machine, state.clock)` (`machinery.ts:1625`), i.e. `realisticResaleValueCents`; ignores caller price labels (`IGNORED_SELL_MACHINE_PRICE_KEYS`) |
| Leased/pledged/in-use machine cannot be sold or auctioned | Pass | source-verified | `LEASED_MACHINE`, lien guard, `MACHINE_IN_USE` (sell); same checks in auction settlement (`machinery-auction.ts:290–345`) |
| NAV counts asset OR proceeds (never both) | Pass | source-verified | NAV sums `machine.resaleValueCents` (`scoring.ts:862–864`); sale removes the machine from `machinery.machines` and credits `cash`, and charges `equipment` credit + `other_income`/`equipment_disposal_loss` so the balance sheet balances (sell handler 1630–1690; auction 455–500) |
| Score includes machinery in holding and liquidation NAV | Pass | source-verified | `collectRawSums` `scoring.ts:862`; liquidation includes `liquidation.machinery` (`scoring.ts:1848`) |

## End-to-end trace

- **Exposed:** `sell_machine` (order 45), `list_machine_auction` (45.5),
  `settle_machine_auction` (45.6), `relist_machine_auction` (45.7), `get_nav_breakdown`.
- **Reachable:** the machine must be owned (not leased), un-busy, un-pledged and (for
  sprayers) clean; auction listing is refused while a work order binds the machine.
- **Executed:** all three routes price from the persisted condition/hours and the single
  `appraisalResaleCents` authority; each posts one balanced ledger entry.
- **Effective:** resale proceeds reach cash; asset book value is credited to `equipment`
  (capped at the live balance) with gain/loss booked; the asset is removed.
- **Observable:** `get_machinery_status` gives `estimatedAgeYears` and
  `conditionAtResaleCents`; auction result publishes `bookCents`, `navMarkCents`,
  `noisePct`, `cappedByAuthority`, `grossCents`, `netCents`.
- **Settled / durable:** `assertStateInvariants` on every post; machine removed; listing
  status `sold`/`not_sold` persisted.
- **Repeatable:** a relist after a failed reserve is a real transition with one fee.

## Findings

None for resale/auction.

## Outcome

Resale, auction, relist and NAV accounting are wired. **Functional.**
