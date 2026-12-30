# 10 — Resale, auction and NAV value

## Scope

`sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`; valuation through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`; commission, transport, noise, depreciation, relist fee, lien release; cash/receivable/NAV once; no caller price.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Condition resale | `src/farmbench/engine/machinery.ts#resaleValueAtCondition(asset, condition)` on `fullConditionValueCents` | source-verified |
| Realistic resale | `realisticResaleValueCents` → `appraisalResaleCents({appraisal, engineHours, ageYears, haircutPct: 0.25})`: `wear = min(0.6, hours/5000)`, `aging = min(0.4, age*0.05)` | source-verified |
| Net settlement | `auctionSettlement(gross)`: 3% commission (`AUCTION_COMMISSION_RATE`), `AUCTION_TRANSPORT_CENTS = 15_000`, `net = max(0, gross − commission − transport)` | source-verified |
| Auction hammer | `auctionRealisedGrossCents`: `appraisalResaleCents` on book × condition, seeded ±10% noise (`AUCTION_MARKET_NOISE_PCT`) on the `machinery.auction` stream; `machineryAuctionQuoteFor` caps it at `navMarkCents * 1.10` | source-verified |
| Legacy constants | `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4` exported but have **no hammer caller** (F49-02 comment) | source-verified |
| Direct sale | `sell_machine` (order 47, phase `M/A/E`): `machineSaleQuoteCents` → `auctionSettlement`; posts cash/equipment/gain/loss; `sellMachine` removes the asset; caller price keys ignored (`IGNORED_SELL_MACHINE_PRICE_KEYS` + `ignoredArgs`) | source-verified |
| Lien gate | `lienSaleGuard` checked by `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` → `SALE_REQUIRES_LIEN_RELEASE` naming `release_lien` / `pay_off_lien` | source-verified |
| Leased kit | `sell_machine`/`list`/`relist` refuse `LEASED_MACHINE`; `realisticResaleValueCents` returns 0 for leased | source-verified |
| In-use gate | `boundMachineIds` / `herdsReferencingMachine` → `MACHINE_IN_USE` | source-verified |
| Listing | `list_machine_auction`: single open listing per machine (`ALREADY_LISTED`), concurrency cap `FOUNDATION_BOUNDS.maxMachineAuctions`, optional integer reserve compared to **gross** | source-verified |
| Settlement | `settle_machine_auction`: reserve fail → `not_sold`, posts flat `AUCTION_RELIST_COST_CENTS` (7,500¢) once per listing (`auction-failed-fee:<id>`) and returns `relist_machine_auction`; success → ledger cash/equipment/gain/loss, machine removed, listing `sold`, `MACHINE_AUCTION_SOLD` notice | source-verified |
| Relist | `relist_machine_auction`: only `not_sold`; never re-charges the fee (`relistFeeCents: 0`); optional new reserve | source-verified |
| NAV | `scoreFarmRun` → `collectRawSums` sums `machine.resaleValueCents`; selling credits `equipment` to `bookValue` and posts gain/loss, so NAV cannot double-count the asset | source-verified |
| Invariants | `assertStateInvariants` ensures a sold machine id is removed and no dangling reference (e.g. `herdsReferencingMachine`); auctions state validated | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` each registered once with closed schemas; price args ignored and echoed |
| Reachable | Pass — any delivered, non-leased, non-pledged, unbound machine can be sold/auctioned |
| Executed | Pass — handler computes the engine quote, posts the ledger, removes the asset |
| Effective | Pass — hammer is bounded by the shared NAV authority (no NAV pump); commission/transport netted |
| Observable / recoverable | Pass — `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `LEASED_MACHINE`, `ALREADY_LISTED`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `AUCTION_STATE` all name the enabling tool |
| Settled / durable | Pass — ledger posts once; the listing reaches a terminal state; equipment basis credited |
| Repeatable | Pass — relisting after a failed reserve works once per listing with no fee repeat |

## Findings in this stage

- **F-06 (Low)** — the prompt's 4%/yr-to-0.4 depreciation is stale: the hammer now uses `appraisalResaleCents` (5%/yr cap 40% + 60% hours wear + 25% haircut) capped at 1.10× NAV, and the 4%/0.4 constants are legacy exports with no hammer caller. See [findings-and-fixes.md](findings-and-fixes.md).

## Notes

- "Receivable" is not used: settlement is cash on the sale tick (equipment disposal path does not create a receivable). This matches the design; the prompt's wording is generic.
- The failed-sale fee is posted on `settle_machine_auction`, not on `relist_machine_auction`; the relist is free.

## Stage outcome

**Fully functional (technical)** — valuation, auction mechanics and NAV reconciliation are live and caller-proof; the prompt's depreciation arithmetic is stale.

**Evidence class:** source-verified. **Runtime:** not probed.
