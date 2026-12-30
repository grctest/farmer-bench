# 10. Resale, auction and NAV value

## Scope

`sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`; 3% commission + 15,000¢ transport; depreciation; ±10% noise; relist fee; lien gate; cash/receivable/NAV post once; no caller price.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Direct sale quote from condition/hours/age haircut | `machinery.ts#machineSaleQuoteCents` → `realisticResaleValueCents` (569) → `resaleValueAtCondition` (493) + `appraisalResaleCents` | source-verified | Pass |
| Auction gross from book/condition/hours/age + noise | `machinery.ts#auctionRealisedGrossCents` (2058) (uses `appraisalResaleCents`, then ±`AUCTION_MARKET_NOISE_PCT=0.1` via `machinery.auction` stream) | source-verified | Pass |
| Hammer capped by persisted NAV mark | `tools/registry/machinery-auction.ts#machineryAuctionQuoteFor` (line 39): `min(realised, navMark × 1.1)` | source-verified | Pass |
| 3% commission + 15,000¢ transport | `machinery.ts#AUCTION_COMMISSION_RATE=0.03`, `#AUCTION_TRANSPORT_CENTS=15_000`, `#auctionSettlement` (2218) | source-verified | Pass |
| Reserve check on gross; failed reserve posts 7,500¢ once | `auctionMeetsReserve` (2125), `settle_machine_auction` failed branch (once-key `auction-failed-fee:<listingId>`; `AUCTION_RELIST_COST_CENTS=7_500`) | source-verified | Pass |
| Relist charges no second fee; optional new reserve | `relist_machine_auction` (562) keeps `relistCostCents`, returns `relistFeeCents: 0` | source-verified | Pass |
| ~4%/yr depreciation to 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04`, `AUCTION_MIN_AGE_FACTOR=0.4` are retained **legacy** constants; live hammer uses `appraisalResaleCents` (5%/yr, 0.4 cap) | source-verified | **Deviation (F-UT75-04)** |
| Lien-release gate | `lienSaleGuard` in `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` | source-verified | Pass |
| Leased machine cannot sell/auction | `LEASED_MACHINE` on `sell_machine`, `list_machine_auction`, `relist_machine_auction` | source-verified | Pass |
| No caller price | `IGNORED_SELL_MACHINE_PRICE_KEYS` echoed on `sell_machine`; `equipmentDealerQuote` echoes price keys on auction tools; caller `reservePriceCents` only gates, never prices | source-verified | Pass |
| Cash/receivable/NAV post once | `applyEffects` post (`cash` debit proceeds, `equipment` credit book, `other_income`/`equipment_disposal_loss`), asset removed; status `sold` blocks a second settlement | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `sell_machine` (order 45, M/A/E); `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7), all M/A/E, generated schemas reading `machineId`/`listingId`/`reservePriceCents` (aliases normalized); caller price keys echoed. |
| Registration / availability | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` + `machinery-auction.ts#auctionToolEntries`; `availableToolsForState` phase filter only. |
| Handler | `sell_machine` rejects unknown/leased/lien/in-use/herd-bound/dirty-sprayer, then quotes and settles. `list_machine_auction` creates a listing (cap `FOUNDATION_BOUNDS.maxMachineAuctions`). `settle_machine_auction` computes the quote, checks reserve, posts the fee or settles; `relist_machine_auction` reopens a `not_sold` listing. |
| Engine mutation | `state.machineAuctions[]` (status open/relisted/not_sold/sold/withdrawn, `realisedPriceCents`, `relistCostCents`), machine removal, `state.ledger`, `finance.cashCents`. |
| Scheduler / Night caller | No Night settlement; all four are synchronous ledger-mutating tools. `closeMachineAuctionListings` closes listings when the machine leaves the fleet. |
| Persisted state & invariants | `machineAuctions` ids unique, money non-negative, ledger balanced; invariants run post-invoke in the dispatcher; `assertStateInvariants` checks ledger cash equals `finance.cashCents`. |
| Observation / alert | `get_machinery_status` `saleQuoteCents`, `resaleValueCents`, `bookValueCents`, `conditionAtResaleCents`; `MACHINE_AUCTION_SOLD`/`MACHINE_AUCTION_UNSOLD` notices (unsold maps to `relist_machine_auction`); `get_nav_breakdown` machinery bucket. |
| Ledger / NAV settlement | Sale/auction: `cash` debit net proceeds, `equipment` credit `machineBookValueCents` (capped by the live equipment balance), `other_income`/`equipment_disposal_loss` for gain/loss; commission and transport reduce gross to net. NAV holds the machine at `resaleValueCents` until removed. |
| Exact source symbol(s) | `engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionHammerWithReserve`, `#auctionSettlement`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_MARKET_NOISE_PCT`, `#AUCTION_RELIST_COST_CENTS`, `#machineAgeYearsAt`, `#appraisalResaleCents`; `tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`, `#auctionToolEntries`; `tools/registry/machinery.ts#sell_machine`. |

## Notes

- The live auction no longer has a separate 4%/yr curve: both NAV and the hammer start from `appraisalResaleCents` (wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears×0.05)`, then the 0.25 used-sale haircut), and the hammer is bounded by `navMark × 1.1`. The old constants remain exported and are a documentation trap (F-UT75-04).
- On a falling market, the `navMark × 1.1` cap means the hammer can (within one noise band) exceed NAV but never pump it; on a rising draw the gross is clamped down.
- `SALE_REQUIRES_LIEN_RELEASE` is checked on all sale outlets and names `release_lien`.

## Finding

- **F-UT75-04 (Low)** — legacy `AUCTION_AGE_DEPRECIATION_PER_YEAR` / `AUCTION_MIN_AGE_FACTOR` / `AUCTION_HOURS_SCALE` are exported but no longer price the hammer (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage status

**Partially functional** (source-verified): the sale/auction/settlement chain is live and caller-price-proof; the published legacy depreciation constants disagree with the live appraisal basis.
