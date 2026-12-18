# Stage 10: Resale, auction and NAV value

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` each registered once with aliases. |
| Reachable | PASS | Lien gate `SALE_REQUIRES_LIEN_RELEASE`, `LEASED_MACHINE`, `MACHINE_IN_USE`, `ALREADY_LISTED`, `NEEDS_RELIST` with enabling tools. |
| Executed | PASS | Handlers route to engine quote/settlement helpers; cash/receivable posted via `applyEffects` once. |
| Effective | PARTIAL | Prices caller-proof and depreciated; used-unit minted NAV ≈59% below its price (RT3-USED-NAV). |
| Observable and recoverable | PASS | `get_machinery_status` exposes sale quote, book value, condition-applied value, age; relist/dealer notice codes. |
| Settled and durable | PASS | `auctionSettlement` nets 3% + 15,000¢ once; failed-sale fee once; NAV bucket includes machinery resale. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Primary sale.** `sell_machine` (`machinery.ts#machineryToolEntries` line 1460) ignores caller price keys (`IGNORED_SELL_MACHINE_PRICE_KEYS`, echoed in `ignoredArgs`), checks lien (`lender.ts#lienSaleGuard`) and work-order binding, computes `grossCents = machineSaleQuoteCents(machine, clock)` = `realisticResaleValueCents` (condition once, then hours/age/haircut), then `auctionSettlement(gross)` nets 3% commission and 15,000¢ transport. Cash/gain/loss posted once via `applyEffects` with `sellMachine(..., {cashAlreadyPosted: true})`.
- **Auction.** `list_machine_auction` records an optional reserve and refuses leased/in-use/duplicate listings. `settle_machine_auction` draws `auctionRealisedGrossCents` from book × condition `[0,1]` × hours `1/(1+h/4000)` × age `max(0.4, 1 − 0.04·years)` × seeded ±10% noise (`machinery.ts:1954–2010`), gates reserve on gross (`auctionMeetsReserve`), and settles net of `AUCTION_COMMISSION_RATE` 0.03 and `AUCTION_TRANSPORT_CENTS` 15,000 (`auctionSettlement`, lines 2106–2125). Failed reserve stamps `not_sold` and posts the flat 7,500¢ fee once (`relistCostCents` marker); `relist_machine_auction` charges `AUCTION_RELIST_COST_CENTS` 7,500 and reopens without re-charging. Book basis is `fullConditionValueCents(machine)` (stable full-condition), not the already-depreciated opening resale.
- **Caller-proof.** No buyer price is honoured; `bookCents`/reserve are engine-derived; `lienSaleGuard` blocks pledged units until `release_lien`.
- **NAV.** `scoring.ts#computeDetailedNav` sums `machine.resaleValueCents` into the `machinery` bucket (line 780); both holding/forced bases include it. The documented opening-fleet basis-vs-quote split remains (scoring.md §23), but in-run purchases mint from the same `realisticResaleValueCents` authority.
- **Symbols.** `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`, `#machineBookValueCents`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_RELIST_COST_CENTS`, `#USED_MACHINE_SALE_HAIRCUT_PCT`; `transaction-friction.ts#appraisalResaleCents`; `machinery-auction.ts#auctionToolEntries`; `lender.ts#lienSaleGuard`; `scoring.ts#computeDetailedNav`.

## Entity-specific checks

- Auction nets 3% commission + 15,000¢ transport, depreciates ~4%/yr to a 0.4 floor, ±10% seeded noise, 7,500¢ relist, and honours lien release — source-verified.
- Cash, receivable and NAV post once; no buyer-supplied price — source-verified.
- **RT3-USED-NAV:** used unit bought at 8,400,000¢ mints NAV ≈3,480,000¢ (16M × 0.58 × 0.50 × 0.75), ~59% below price — source-verified arithmetic, Open.

## Findings

- `RT3-USED-NAV` **Medium** — used purchase mints NAV far below its price (Open).

Back to the [pack index](README.md).
