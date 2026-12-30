# 11. Resale, auction and NAV

## Scope anchor

`resaleValueAtCondition` prices from persisted condition/hours and
`auctionRealisedGrossCents` applies 3% commission + 15000¢ transport, 4%/yr
depreciation with 0.4 floor, ±10% noise, 7500¢ relist (now: see F-03 for the
actual basis). Private sale, auction and relist consume the same condition
truth; `postLedgerEntry` posts cash and inventory once; `scoreFarmRun` counts
either the asset or the proceeds in NAV, never both.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Condition price | `engine/machinery.ts#resaleValueAtCondition` (line 493) | `round(fullConditionValueCents × clamp(condition)/100)`. Hours/age/haircut are *not* in this helper; they are applied by `realisticResaleValueCents`/`machineSaleQuoteCents`. | source-verified |
| Realistic resale | `machinery.ts#realisticResaleValueCents` (line 569) → `engine/transaction-friction.ts#appraisalResaleCents` (line 122) | `appraisal = fullConditionValue × condition`; then `wear = min(0.6, hours/5000)`, `aging = min(0.4, ageYears×0.05)`, then 25% used-sale haircut. Leased machines return 0. | source-verified |
| Direct sale | `tools/registry/machinery.ts#sell_machine` (line 1503) | `gross = machineSaleQuoteCents(machine, clock)` (= realistic resale); `auctionSettlement` nets 3% commission + 15000 transport; posts cash/equipment/other_income/loss once; removes the asset via `sellMachine`; refuses leased, pledged, in-use, herd-referenced, dirty-sprayer machines. | source-verified |
| Auction hammer | `machinery.ts#auctionRealisedGrossCents` (line 2058) | Values from the same `appraisalResaleCents` basis (condition once, hours, age, haircut) then applies ±10% seeded `machinery.auction` noise; reserves compared against gross. | source-verified |
| Auction fees | `machinery.ts#AUCTION_COMMISSION_RATE` = 0.03, `#AUCTION_TRANSPORT_CENTS` = 15000, `#AUCTION_MARKET_NOISE_PCT` = 0.1, `#AUCTION_RELIST_COST_CENTS` = 7500, `#auctionSettlement` (line 2218) | Commission = round(gross×0.03), net = max(0, gross − commission − transport). Failed reserve posts the 7500 once (once-key) and relist never charges again. | source-verified |
| Auction tools | `tools/registry/machinery-auction.ts` `list_machine_auction` (106), `settle_machine_auction` (252), `relist_machine_auction` (562) | `machineryAuctionQuoteFor` caps the seeded hammer at `navMark × 1.1` using persisted `resaleValueCents` (single valuation authority); settles and removes the asset with one balanced posting; leased/bound/lien machines refused. | source-verified |
| NAV | `engine/scoring.ts#collectRawSums` (line 862) | `machinery` bucket = sum of `machine.resaleValueCents`; a sold/auctioned machine is removed from `state.machinery.machines`, and cash proceeds are in the cash bucket. Cannot count both. | source-verified |
| Depreciation drift | `machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `#AUCTION_MIN_AGE_FACTOR` (0.4) | Exported legacy constants with **no consumer**; live depreciation is 5%/yr with a 0.4 age floor inside `appraisalResaleCents` (F-03). | source-verified |

## End-to-end trace

`sell_machine`/`settle_machine_auction` → `machineSaleQuoteCents` or
`machineryAuctionQuoteFor` → `auctionSettlement` → `applyEffects('post')`
(cash/equipment/gain/loss) → `sellMachine`/filter removes asset → scoring
sums remaining machines + cash once. Observation `get_machinery_status` shows
`resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`,
`conditionAtResaleCents`.

## Verdict

**Partially functional (source-verified)**: resale/auction/NAV loop is present;
the published age-depreciation constants are dead legacy (F-03) and the
condition-only basis is often described as including hours (F-04).
