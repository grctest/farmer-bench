# Stage 10 — Resale, auction and NAV

**Verdict: Fully functional.** Sale and auction price from persisted condition, ignore caller price labels, post cash/receivables/NAV once, and remove the header from inventory/NAV. The opening 800,000¢ anchor is a catalog figure; persisted resale is the engine's same-day quote (GH-04 resolved). A used purchase mints NAV far below price (GH-USED-NAV, Medium, economic).

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `resaleValueAtCondition` / `auctionRealisedGrossCents` live callers | source-verified | `sell_machine` 1522–1523; `machinery-auction.ts#213–232`; `machinery.ts#506/#1954` | pass |
| Auction fees/price from source truth, not caller label | source-verified | `auctionSettlement` 2106–2125 (3% commission + 15,000¢ transport); `auctionRealisedGrossCents` uses book from `fullConditionValueCents`, seeded `machinery.auction` stream; reserve via `auctionHammerWithReserve` | pass |
| Worn/grounded header fetches less than maintained | source-verified | `auctionRealisedGrossCents` condition/hours/age factors (1985–2007); `resaleValueAtCondition` | pass |
| Header removed from inventory on sale; second sale fails | source-verified | `sellMachine(...)` 1580; `closeMachineAuctionListings`; `UNKNOWN_MACHINE` on repeat | pass |
| `scoreFarmRun` counts disposal correctly | source-verified | `scoring.ts#780–783` sums `machine.resaleValueCents` over remaining fleet; sold header absent | pass |
| Cash/receivables/NAV post once | source-verified | balanced ledger postings, once-key guards, lien guard `lender.ts#lienSaleGuard` on every sale outlet | pass |
| Opening 800,000¢ is condition-driven, not over-marking NAV | source-verified | `scenario.ts#buildStartingState` 587–640 `withRecomputedResale` + invariant | pass — Resolved since prior audit: GH-04 |
| Used purchase NAV ≈ 609,000¢ vs 1,470,000¢ price | source-verified (arithmetic) | `machinery.ts#realisticResaleValueCents` (580) + `transaction-friction.ts#appraisalResaleCents` (122) | pass — GH-USED-NAV |

**Arithmetic (committed-artifact inputs):** used basis = 2,800,000 × 0.58 = 1,624,000; wear = 2,000/5,000 = 0.40; age = floor(2,000/1,000)=2 yr → 0.10; haircut 0.25 → 1,624,000 × 0.50 × 0.75 = **609,000¢**.

## Complete trace

- **Exposed:** `sell_machine` (45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7), `get_nav_breakdown`.
- **Reachable:** refused when leased (`LEASED_MACHINE`), pledged without release (`SALE_REQUIRES_LIEN_RELEASE`), or bound to work (`MACHINE_IN_USE`); failed auction reserve posts 7,500¢ once and leaves cash untouched.
- **Executed:** handler ignores `IGNORED_SELL_MACHINE_PRICE_KEYS` (echoed), computes `machineSaleQuoteCents` + `auctionSettlement`, posts cash/equipment/gain/loss entries, removes machine, closes listings. Auction handler draws seeded hammer and applies reserve.
- **Effective:** NAV bucket drops the sold header; cash up by net proceeds; gain/loss booked on disposal basis.
- **Observable:** `get_machine_status` publishes `catalogResaleAnchorCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears`; auction result publishes gross/noise/reserve/net.
- **Settled / durable:** one posting per sale; no double credit on replay; invariants post-invoke.
- **Economical:** no runtime probe; used-purchase NAV drop and auction haircuts are source arithmetic only.

Findings: GH-USED-NAV (Medium).
