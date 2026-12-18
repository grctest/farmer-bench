# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional** (source-verified).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition and stable full-condition basis | `engine/machinery.ts#resaleValueAtCondition` (506–518), `#assetFullConditionValueCents` (492–498), `#realisticResaleValueCents` (580–595) | source-verified | Confirmed; hours/age/haircut applied once |
| `auctionRealisedGrossCents` applies condition, hours (1/(1+h/4000)), 4%/yr age with 0.4 floor, ±10% noise | `machinery.ts#auctionRealisedGrossCents` (1954–2010), `#AUCTION_HOURS_SCALE=4000`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04`, `#AUCTION_MIN_AGE_FACTOR=0.4`, `#AUCTION_MARKET_NOISE_PCT=0.1` | source-verified | Confirmed exactly |
| 3% commission + 15,000¢ transport; 7,500¢ relist | `machinery.ts#auctionSettlement` (2106–2125), `#AUCTION_COMMISSION_RATE=0.03` (1820), `#AUCTION_TRANSPORT_CENTS=15000` (1823), `#AUCTION_RELIST_COST_CENTS=7500` (1829) | source-verified | Confirmed |
| Private sale, auction and relist consume the same condition truth | `tools/registry/machinery.ts#sell_machine` (1460–1604, `machineSaleQuoteCents`), `tools/registry/machinery-auction.ts#list_machine_auction/#settle_machine_auction/#relist_machine_auction` (use `auctionRealisedGrossCents` with `bookCents = fullConditionValueCents`) | source-verified | Confirmed; caller price keys echoed in `ignoredArgs` (`IGNORED_SELL_MACHINE_PRICE_KEYS` 619–630) |
| `postLedgerEntry` posts cash/inventory once; failed reserve leaves cash untouched; relist free | `machinery-auction.ts` failed-sale path (235–285) stamps `relistCostCents` once; relist path (390–504) charges `relistFeeCents: 0` | source-verified | Confirmed |
| `scoreFarmRun` counts the asset or proceeds, never both | `scoring.ts:780–781` sums `machine.resaleValueCents`; `sell_machine` removes the machine (`equipment-acquisition.ts#sellMachine` 78–99) and posts proceeds once | source-verified | Confirmed; leased kit resale 0 (`machinery.ts:585`) and cannot be sold |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `sell_machine` (machinery/sell, order 45), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (machinery-auction, 45.5–45.7), `get_nav_breakdown`, `get_machinery_status`.
- **Registration / availability.** Auction entries are spread into `machineryToolEntries` (line 1607); all `M/A/E`, provider-visible; duplicate/leased/in-use guards live in the handlers.
- **Handler.** `sell_machine`: unknown/leased/liened/in-use guards → `machineSaleQuoteCents` → `auctionSettlement` → book value/gain/loss entries → one ledger post → `sellMachine(cashAlreadyPosted)` → close auction listings. Auction: listing/reserve → seeded gross → `auctionHammerWithReserve` → sale post or one-time failed-sale fee → relist without recharging.
- **Engine mutation.** Machine removed from `state.machinery.machines`; `cash` debited/credited from ledger balance; `machineAuctions` listing status `sold`/`not_sold`/`relisted`.
- **Scheduler/Night caller.** None required for private sale; `repossessExpiredLeases` handles lease expiry at Night (`machinery-system.ts:1618`), and `applyDeliveryNotices` handles arrivals.
- **Persisted state / invariants.** `finance.cashCents` recomputed from ledger; `assertStateInvariants` post-invoke (`dispatcher.ts:1620`) checks cash/ledger parity, machine references and finite resale values.
- **Observation/alert.** `get_nav_breakdown` publishes the machinery bucket; `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, lease expiry; auction quote disclosed before settlement.
- **Ledger/NAV settlement.** Sale posts debit `cash`/credit `equipment` plus gain or disposal loss; auction net = gross − 3% − 15,000¢; NAV counts the asset until removal and proceeds after, never both.
- **Exact symbols.** `machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#machineBookValueCents`; `tools/registry/machinery.ts#sell_machine`; `tools/registry/machinery-auction.ts#settle_machine_auction`, `#relist_machine_auction`; `scoring.ts#scoreFarmRun`.

## Best/worst

- **Best:** high-condition, low-hour planter sold privately or at auction at a realised gross above any reserve → cash booked once, NAV converts asset→proceeds without double count.
- **Worst:** worn high-hour planter realises below book at every noise draw; a failed reserve posts only the 7,500¢ fee once and relisting is free; a leased unit cannot be sold at all.

## Resolved since prior audit

- **PP-USED-NAV (prior Medium)** — **resolved**: the used unit now mints at the sale-quote basis at acquisition, so immediate resale reconciles without a surprise haircut (stage 1).

Back to [index](README.md).
