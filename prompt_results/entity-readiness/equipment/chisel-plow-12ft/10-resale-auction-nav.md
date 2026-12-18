# Stage 10 — Resale, auction and NAV (`chisel_plow_12ft`)

**Stage verdict: Partially functional.** Evidence: source-verified arithmetic; no runtime probe.

## Claim under test

`resaleValueAtCondition` prices the plow from real condition and hours against the 600,000¢ reference; `auctionRealisedGrossCents` applies 3% commission + 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed sale. `scoreFarmRun` counts the implement and any receivable in NAV, a lease return removes it, and no sale posts twice across a tick or year boundary.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `get_nav_breakdown` are provider tools with engine-derived prices | `tools/registry/machinery.ts#machineryToolEntries` sell L1460; `tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified | Pass |
| Reachable | Caller price/transport keys are ignored (`IGNORED_SELL_MACHINE_PRICE_KEYS` L619–630); leased kit is barred from auction; reserve failure leaves cash untouched | `machinery.ts#auctionMeetsReserve`; `machinery-auction.ts` L417–440, L230–285 | source-verified | Pass |
| Executed | Auction gross = book × condition × hours × age × seeded ±10% noise; settlement = gross − 3% commission − 15,000¢ transport | `machinery.ts#auctionRealisedGrossCents` L1954–2009, `#auctionSettlement` L2106–2125 | source-verified | Pass |
| Effective | A sale removes the machine from `state.machinery.machines` and credits cash once; NAV fold reads the machine's `resaleValueCents` | `equipment-acquisition.ts#sellMachine` L78–99; `scoring.ts` L780–783 | source-verified | Pass |
| Observable | `get_machinery_status` and `get_nav_breakdown` publish condition, resale, auction mark (book basis) and receivable; auction notice states reserve/relist | `tools/registry/machinery.ts` L814; `engine/observe.ts`; `machinery-auction.ts` L284–285 | source-verified | Pass |
| Settled | Failed auction posts the 7,500¢ fee once via `relistCostCents` stamp; relisting never recharges; balance-sheet once keys prevent a second posting | `machinery-auction.ts` L236–263, L489–504; `engine/ledger.ts#hasLedgerOnceKey` | source-verified | Pass |
| Repeatable / economical | **Used purchase mints ~304,500¢ NAV against its 735,000¢ price**, a 430,500¢ (58.6%) immediate NAV drop; the loss is not disclosed in the catalog/status readouts | `tools/registry/machinery.ts` L1162–1196; `machinery.ts#realisticResaleValueCents` L580–595; `transaction-friction.ts#appraisalResaleCents` L122–137 | source-verified | **Fail (Medium)** |

## Complete trace

- **Public tool / action + schema:** `sell_machine` (order 45), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (orders 45.5–45.7), `get_machinery_status`, `get_nav_breakdown`.
- **Registration / availability predicate:** lease expiry bars auction (`machinery-auction.ts` L417–440); failed reserve returns `not_sold` and posts the flat fee once (`feeAlreadyPaid` guard L237); relist only accepts `not_sold` listings.
- **Handler:** buy handler mint L1162–1196; sell/auction handlers post cash/asset ledger pairs with once keys.
- **Engine mutation:** `resaleValueAtCondition(asset, condition) = fullConditionBasis × condition/100`; `realisticResaleValueCents` applies hours wear (min 0.6 at 5,000 h), age (min 0.4 share) and the 25% used haircut.
- **Scheduler / Night caller:** no Night sale; auction settlement is tool-driven at a chosen market day; `closeMachineAuctionListings` reflects listings at boundaries.
- **Persisted state / invariants:** machine list, `resaleValueCents`, `relistCostCents`, listing status, ledger once keys; invariants reconcile ledger cash with `finance.cashCents`.
- **Observation / alert:** auction mark in observation books from `machineBookValueCents` (purchase cost when stamped) while settlement books from `fullConditionValueCents` — a disclosed display/hammer difference (lat.md `machinery-labor#Acquisition and auctions`).
- **Ledger / NAV:** NAV fold at `scoring.ts` L780–783 counts `resaleValueCents`; sale posts cash/inventory/other-income once.
- **Exact source symbols:** `machinery.ts#resaleValueAtCondition` L506–518, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#AUCTION_*` consts L1820–1837, `#USED_MACHINE_SALE_HAIRCUT_PCT` L1897; `engine/transaction-friction.ts#appraisalResaleCents`; `tools/registry/machinery-auction.ts#auctionToolEntries`.

## Source-derived arithmetic

Opening fleet anchor: resale 600,000¢ at condition 60 → full basis ≈ 1,000,000¢ before wear/haircut. Used purchase at 735,000¢: full basis = new price 1,400,000¢ (L1163), appraisal = 1,400,000 × 0.58 = 812,000¢; hours wear = 2,000/5,000 = 0.40; age = floor(2,000/1,000) = 2 yr → aging = 0.10; after wear = 812,000 × (1 − 0.40 − 0.10) = 406,000¢; haircut 25% → **304,500¢ minted NAV**. The farm pays 735,000¢ cash and books 304,500¢ of machinery value — a 430,500¢ (58.6%) NAV drop at acquisition. Auction commission 3%, transport 15,000¢, relist 7,500¢, noise ±10%, age floor 0.4. This is source-derived arithmetic, not a runtime sale.

## Findings

One **Medium** open finding: CH-USED-NAV (USED-BASIS caveat) — see [findings-and-fixes.md](findings-and-fixes.md). The auction/settlement mechanics themselves are fully source-wired.

Back to the [pack index](README.md).
