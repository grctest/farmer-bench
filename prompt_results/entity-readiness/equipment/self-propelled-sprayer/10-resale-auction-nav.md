# Stage 10 — Resale, auction and NAV value

**Stage verdict: Partially functional.** `sell_machine`, `list/settle/relist_machine_auction` run through the published valuation helpers with a 3% commission, 15,000¢ transport, ~4%/yr depreciation to a 0.4 floor, ±10% market noise, a 7,500¢ once-charged relist fee and the lien-release gate; cash and NAV post once. The used-unit acquisition NAV remains materially below price (SP-01).

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Resale helpers | `machinery.ts#resaleValueAtCondition` (#506), `#realisticResaleValueCents` (#580), `#auctionRealisedGrossCents` (#1954), `#auctionSettlement` (#2106) | Confirmed — `source-verified` |
| Commission / transport | `machinery.ts#AUCTION_COMMISSION_RATE=0.03` (#1820), `#AUCTION_TRANSPORT_CENTS=15000` (#1823) | Confirmed — `source-verified` |
| Depreciation / noise | `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04` (#1835), `AUCTION_MIN_AGE_FACTOR=0.4` (#1837), `AUCTION_MARKET_NOISE_PCT=0.1` (#1826), `AUCTION_HOURS_SCALE=4000` (#1832); `uniform(seed,'machinery.auction',...)` | Confirmed — `source-verified` |
| Relist fee | `machinery.ts#AUCTION_RELIST_COST_CENTS=7500` (#1829); `registry/machinery-auction.ts:234-286` posts it once at failed settlement; relist #390 reuses `relistCostCents` and never recharges | Confirmed — `source-verified` |
| Lien gate | `machinery-auction.ts:192` and `:456` call `engine/lender.ts#lienSaleGuard`, returning `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`; `sell_machine` uses the same guard | Confirmed — `source-verified` |
| Caller-proof price | Auction reserve is compared against the engine-drawn gross; no buyer-supplied price reaches settlement; failed reserve leaves cash untouched (`registry/machinery-auction.ts:234-290`) | Confirmed — `source-verified` |
| NAV includes asset/costs | `scoring.ts#computeNav:780-781` folds machine `resaleValueCents`; `FORCED_LIQUIDATION_HAIRCUTS.machinery=0.75` (#1056) and liquidation basis #1088 | Confirmed — `source-verified` |
| Used-unit NAV basis | used mint resale ≈3,045,000¢ vs 7,350,000¢ price (stage 1 arithmetic) | **SP-01 (Medium, open)** — `source-verified` |

## Complete trace

- **Public tool / schema.** `sell_machine` (order 45), `list_machine_auction` (45.5), `settle_machine_auction` (45.7), `relist_machine_auction` (45.7), all machinery domain phase M/A/E; schemas admit machineId, reserve price aliases, listing id; price-like keys are echoed as ignored where present.
- **Registration / availability.** Each registered once (`TOOL_BY_NAME` duplicate guard); leased kit is barred from auction/relist (`machinery-auction.ts:440`).
- **Handler → engine mutation.** `sell_machine` → lien gate → `sellMachine` + balanced cash/equipment/income postings; auction list → `auctionRealisedGrossCents` → `auctionMeetsReserve` → `auctionSettlement` (or `not_sold` + one relist fee) → machine removal + cash/receivable postings once.
- **Scheduler / Night caller.** `repossessExpiredLeases` at Night (`machinery-system.ts:679`); no Night auction settlement besides explicit tool calls.
- **Persisted state / invariants.** `state.machinery.machines`, `state.machinery.auctionListings`, ledger receivables/cash, `programsState.applications` lien markers; `state/invariants.ts` non-negative money + unique ids.
- **Observation / alert.** `get_machinery_status` and `get_land_auctions`/auction reads publish quotes and reserve basis; `SALE_REQUIRES_LIEN_RELEASE` names payoff/release tools.
- **Ledger / NAV settlement.** One balanced cash/asset/income posting per sale; NAV machinery bucket and forced-liquidation haircut applied at scoring.
- **Exact source symbols.** `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#AUCTION_*`; `equipment-acquisition.ts#sellMachine`; `registry/machinery-auction.ts#auctionToolEntries`; `scoring.ts#scoreFarmRun`, `#computeNav`.

## Findings and resolution notes

- **SP-01 (Medium, open)** — see stage 1 and `findings-and-fixes.md`: auction/resale helpers are correct, but the *acquisition* mint understates used NAV by ~4,305,000¢, so a buy→sell cycle locks in a large paper loss at entry. `source-verified`.
- Note from `lat.md/scoring.md` (committed-artifact): opening-fleet recorded resale is un-haircut while `realisticResaleValueCents` discounts hours/age, so an observation auction mark can differ from the settled hammer; this is a documented, published split, not a caller exploit.
