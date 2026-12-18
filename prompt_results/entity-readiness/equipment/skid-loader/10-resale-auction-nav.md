# Stage 10 — Resale, auction and NAV value

**Stage verdict: Partially functional** (used-unit mint NAV is ~58.6% below purchase price; tracked as SKL-USED-NAV, Medium).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` exist once each with complete schemas | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (sell order 45); `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` (45.5–45.7) | source-verified | Pass |
| `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement` are the live authorities | `src/farmbench/engine/machinery.ts` lines 506, 580, 1954, 2106 | source-verified | Pass |
| Auction nets 3% commission + 15,000¢ transport | `machinery.ts#AUCTION_COMMISSION_RATE = 0.03`, `#AUCTION_TRANSPORT_CENTS = 15_000`; `auctionSettlement` lines 2118–2124 | source-verified | Pass |
| ~4%/yr depreciation to a 0.4 floor, ±10% noise | `machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `#AUCTION_MIN_AGE_FACTOR = 0.4`, `#AUCTION_MARKET_NOISE_PCT = 0.1`; `auctionRealisedGrossCents` lines 1985–2008 | source-verified | Pass |
| Relist costs 7,500¢ once (on failed settlement, not relist) | `machinery.ts#AUCTION_RELIST_COST_CENTS = 7500`; `machinery-auction.ts` settle lines 234–270, relist lines 489–505 | source-verified | Pass |
| Lien-release gate on every sale outlet | `src/farmbench/engine/lender.ts#lienSaleGuard`, called by sell_machine (machinery.ts line 1489), settle & relist (machinery-auction.ts lines 192, 456) | source-verified | Pass |
| Cash/receivable/NAV post once; no buyer-supplied price | balanced `applyEffects` postings; caller price keys echoed in `ignoredArgs`; reserve is a gate, not a price | source-verified | Pass |
| Used purchase mints NAV 652,500¢ vs 1,575,000¢ price | arithmetic over `resaleValueAtCondition`, `appraisalResaleCents`, `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` | source-derived arithmetic | **Divergent (Medium)** |

### Used-mint arithmetic (source-derived)

```
fullConditionValueCents = purchase_price_cents = 3,000,000
conditionFactor         = 58 / 100                         → 1,740,000
appraisal wear          = min(0.6, 2000 / 5000)   = 0.40
appraisal aging         = min(0.4, floor(2000/1000)*0.05)= 0.10
afterWear               = 1,740,000 * (1 - 0.40 - 0.10) = 870,000
retained haircut        = 1 - 0.25 = 0.75
minted resale / NAV     = 870,000 * 0.75 = 652,500
```

The buy handler deliberately stamps `fullConditionValueCents = equipment.purchase_price_cents` (not the used price) and mints `resaleValueCents = realisticResaleValueCents(...)` at condition 58 / 2000 h (machinery.ts lines 1162–1196). Scoring sums `machine.resaleValueCents` into the `machinery` NAV bucket (scoring.ts lines 780–781). So acquiring a used loader at 1,575,000¢ destroys 922,500¢ of NAV immediately. This is a deliberate anti-flip design (the docs disclose that realistic resale is lower than book for the opening fleet), but it materially affects economic viability of the used path and is not surfaced as a quote at purchase time.

## Complete loop trace

- **Exposed.** Four entries with closed schemas; `sell_machine` ignores `IGNORED_SELL_MACHINE_PRICE_KEYS`; auction tools accept only a reserve (`reservePriceCents`, a gate) and echo `dealerQuote.ignoredArgs` for any price-like keys.
- **Reachable.** `sell_machine` requires an unleased, unbound, unliened machine; `list_machine_auction` requires the same and refuses a duplicate open listing or a leased machine; `settle_machine_auction` requires an open/relisted listing, meets the reserve check, and honors the lien gate; `relist_machine_auction` only accepts `not_sold`.
- **Executed.** `machineSaleQuoteCents` / `auctionRealisedGrossCents` derive gross from persisted condition, hours, seed, day and machine id; `auctionSettlement` nets commission and transport; `machineBookValueCents` bounds the equipment credit; gain/loss entries balance cash, equipment and `other_income`/`equipment_disposal_loss`. `applyEffects` posts once; the machine is removed from the fleet and open listings are withdrawn via `closeMachineAuctionListings`.
- **Effective.** Cash increases by exactly `netCents`; NAV loses the machine's recorded resale and gains cash; a failed reserve marks the listing `not_sold` and posts the 7,500¢ fee once (stamped as `relistCostCents`), with relist free thereafter. Auction depreciation/hours/noise are all engine-owned.
- **Observable and recoverable.** Data reports `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `noisePct`, `reserveMet`, `ignoredArgs`. Codes: `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` (`release_lien`), `MACHINE_IN_USE` (`cancel_work_order`), `AUCTION_CLOSED`, `NEEDS_RELIST`, `ALREADY_LISTED`, `UNKNOWN_LISTING`.
- **Settled and durable.** All postings are balanced and once-keyed; status transitions (`open`→`relisted`/`not_sold`→`sold`/`withdrawn`) are persisted and block double settlement; scoring includes the machinery bucket and forced-liquidation haircuts (`FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75`, line 1056). Post-invoke invariants run on the committed state.
- **Repeatable and economical.** A second sale of the same machine returns `UNKNOWN_MACHINE`; a second settle of a sold listing returns `AUCTION_CLOSED`. A new season sees persisted condition/hours/resale and a fresh auction draw from the same seed/day coordinate. Technical support passes; the used-path economics are the open caveat. No runtime probe was performed.

**Bottom line:** Resale/auction/NAV are wired end to end and caller-proof; the remaining issue is that a used purchase instantly marks the asset far below what was paid, with no purchase-time disclosure — a Medium economic finding, not a loop blocker.
