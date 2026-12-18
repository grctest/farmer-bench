# Stage 2 — Acquisition and tenure

**Verdict: Partially functional.** Buy/sell/tenure economics are live, state-derived and once-posted; the acquired field loses `parcelFeatures` (LAND-A). Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Tool / action | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `buy_land`, `sell_land` | `leases.ts` order 29 / 29.2, domain `leases`, phase `M/A/E`; closed `inputSchema` with `parcelId|parcel_id`, `financed`, `amountCents`, `dry_run` for buy | — | — | — | — | `leases.ts:770–800,1042–1049` | source-verified |
| Reachable | buy/sell | catalog parcel + cash + owned tenure required | `UNKNOWN_PARCEL`, `ALREADY_HELD`, `NOT_FOR_SALE`, `INSUFFICIENT_FUNDS`, `SALE_REQUIRES_LIEN_RELEASE`, `CROP_STAND_BLOCKS_SALE` | — | rejection data names enabling tools (`borrow_operating_line`, `terminate_crop`) | — | `leases.ts:804–892,1056–1117` | source-verified |
| Executed | buy | — | posts `land` debit / `cash` credit (+ `term_loan` credit when financed); creates owned parcel with `marketValueCents` and optional `mortgageBalanceCents`; creates field; retires starting lease on buyout | `recordPurchaseBasis` stores cost basis; `termLoans` gains land mortgage; `LandParcelState.tenure='owned'` | returns `priceCents`, `closingCostsCents`, `totalCents`, `mortgageCents`, `downPaymentOverridden`, `ignoredArgs` | cash from ledger; land NAV from market value | `leases.ts:893–1037` | source-verified |
| Executed | sell | — | `lienSaleGuard` first; refuses growing stand; computes engine quote/basis/gain/net; posts one balanced entry; removes parcel + its fields; clears CRP election/restriction; removes paid mortgage loans | second sell → `UNKNOWN_PARCEL` (parcel removed) | returns `capitalGainCents`, `netCashCents`, `cashProceedsCents`, `ignoredArgs` caller pricing | cash, `professional_fees`, `term_loan`, `land`, `other_income` | `leases.ts:1050–1306` | source-verified |
| Effective | closing cost / basis / gain / quote / net | — | `PARCEL_CLOSING_COST_PCT = 2`; `parcelCostBasisCents` = price + closing (or market value fallback); `parcelCapitalGainCents = max(0, sale − basis)`; `parcelSaleQuoteCents` = market value or basis; `parcelSaleNetCashCents = quote − 2%` | bounded revaluation: book + 3%/yr ≤10 yr (`revaluedLandQuoteCents`) | — | once, engine-derived | `parcel-transfers.ts:11,34–59,83–151`; `leases.ts:1131–1171` | source-verified |
| Effective | financed LTV | — | `parcelMinimumDownPaymentCents` = max(0, total − 80% of market); caller `amountCents` below floor is overridden and echoed in `ignoredArgs` | mortgage stamp on parcel + term loan | `maxLtvPct:80` | — | `parcel-transfers.ts:61–80,15`; `leases.ts:851–861,1026–1031` | source-verified |
| Effective | tenure → NAV | — | `landMarketValueCents` counts **owned** parcels' `marketValueCents`; `contractedLeaseRentCents` counts **leased** fixed rent as a liability; mortgage balances in obligations | `assertLand`: owned must have market value; leased must have no mortgage | — | dual-basis navCore | `scoring.ts:1505–1546,1561–1564`; `invariants.ts:1660–1673` | source-verified |
| Observable | quotes | — | — | — | `get_land_auctions` publishes reserve/soil/features; `get_nav_breakdown` via `computeDetailedNav` | — | `land-auctions.ts:229–271`; `scoring.ts#computeDetailedNav:1922` | source-verified |
| Recoverable | failure paths | — | non-destructive rejections; no state mutation on failure | — | enabling tools named | no postings | `leases.ts:807–892,1056–1117` | source-verified |

## Source arithmetic (source-only; no runtime)

180,000¢/acre × 35 ac = 6,300,000¢ price; 2% closing = 126,000¢; total = 6,426,000¢. Financed at the 80% LTV floor: min down = 6,426,000 − 0.8×6,426,000 = 1,285,200¢; mortgage = 5,140,800¢. Auction sale reserve (catalog) = 6,300,000¢, opening bid 6,200,000¢, window days 120–135 — inside the horizon. These are derivations, not proof a dispatcher run succeeds.

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `PARCEL_CLOSING_COST_PCT = 2` and `parcelClosingCostsCents` charges buyer / deducts from seller | `parcel-transfers.ts:11,83–88`; `leases.ts:848,1170` | source-verified | Pass |
| `parcelCostBasisCents` includes purchase closing costs, falls back to market value | `parcel-transfers.ts:110–133` | source-verified | Pass |
| `parcelCapitalGainCents` floors gain at zero | `parcel-transfers.ts:91–102` | source-verified | Pass |
| `parcelSaleQuoteCents` / `parcelSaleNetCashCents` post cash, NAV, mortgage once | `leases.ts:1131–1306` (single `postLedgerEntry`, parcel removed, loans filtered) | source-verified | Pass |
| Tenure flips to owned | `leases.ts:935–947,973–978` | source-verified | Pass |
| Owned earns market value in `computeNav`; leased contributes contracted rent only | `scoring.ts:1505–1546` | source-verified | Pass |
| Field created on acquisition carries acres/soil (but not features) | `leases.ts:980–995` | source-verified | **Partial — LAND-A/L-02** |

## Findings

- **LAND-A/L-02 (Medium)** — both buy paths omit `parcelFeatures`; see `findings-and-fixes.md` for exact fix and regressions.
- No money-mint defect: revaluation is bounded (`revaluedLandQuoteCents`), caller price/basis ignored (`ignoredArgs`), capital gain floored at zero.

## Resolved since prior audit

- Capital gain is a bounded revaluation; financed purchase enforces the 80% LTV floor and overrides a low caller down payment (`leases.ts:851–861`). Both previously flagged items are now live and closed.
- `revaluedLandQuoteCents` replaced a calibrated per-acre jump with a persisted-basis annual mark (`parcel-transfers.ts:29–59`).
