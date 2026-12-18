# Stage 2 — Acquisition and tenure

**Stage verdict: Partially functional / Not verifiable for economics.** Purchase is fully wired and posts once with state-derived economics; the only lease route is a late auction (F4), the acquired field loses pivot features (F1), and a rent-liability gap (F2) affects NAV.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `buy_land` (leases, M/A/E, order 29) and `sell_land` (order 29.2); hand-written schema with `parcelId`/`parcel_id` alternatives, `financed`, `amountCents`, `dry_run`; `sell_land` ignores `salePriceCents`/`costBasisCents` (echoed in `ignoredArgs`).
- **Registration / reachability:** single registrations; `availableToolsForState` phase `M/A/E`; cash and catalog required. `buy_land` rejects unknown/held parcels, enforces `PARCEL_MAX_LTV_PCT = 80` via `parcelMinimumDownPaymentCents`, and refuses when cash cannot cover the down payment (`leases.ts:801–892`).
- **Handler / engine mutation:** `priceCents = purchase_price_cents_per_acre × acres` (680,000 × 120 = 81,600,000c), `parcelClosingCostsCents` = 2% (`parcel-transfers.ts#PARCEL_CLOSING_COST_PCT = 2`, 83–88); posts one balanced ledger entry (land debit; cash credit; term_loan credit when financed). Tenure flips to `owned`, `annualRentCents: null`, `marketValueCents: revaluedLandQuoteCents(totalCents, acres, yearIndex)`; buyout retires the starting lease.
- **Scheduler / Night:** `recordPurchaseBasis` and `landMortgageLoanId` persist cost basis and mortgage; `finance.cashCents` reconciled from `accountBalanceCents(ledger,'cash')`.
- **Persisted state / invariants:** `LandParcelState` carries owned tenure, market value, optional mortgage; `assertLand` requires owned `marketValueCents` (1662–1665).
- **NAV:** `scoring.ts#landMarketValueCents` (1506–1515) adds only `tenure === 'owned'` parcels at `marketValueCents`; leased parcels contribute `contractedLeaseRentCents` as an obligations liability (F2 affects this).
- **Observation / alerts:** `get_field_status` publishes soil class and features from catalog; `sell_land` reports `priceSource: 'engine_quote'`, `basisSource: 'parcel_state'`, `ignoredArgs`.
- **Sale:** `sell_land` honours `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`, enabling tool `pay_off_lien`/`release_lien`), requires owned tenure, refuses a growing crop stand, computes `parcelSaleQuoteCents → revaluedLandQuoteCents → parcelCostBasisCents → parcelCapitalGainCents → parcelSaleNetCashCents`, posts one balanced entry, removes parcel and field. `tax.ts#applyPendingLandSaleGains` later applies capital-gain tax treatment once via a `LAND_SALE_TAX_PREFIX` marker (no second cash credit).
- **Economic result:** not verifiable without a fixed-seed run; source shows a purchase is mechanically possible at 81,600,000¢ plus 1,632,000¢ closing, but no profitability claim is made.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| 2% closing cost, cost basis incl. closing, gain floored at zero | `parcel-transfers.ts#parcelClosingCostsCents/#parcelCostBasisCents/#parcelCapitalGainCents` | source-verified |
| LTV floor overrides caller down payment | `parcel-transfers.ts#parcelMinimumDownPaymentCents`; `leases.ts:851–862` | source-verified |
| Owned parcel earns market value, leased only rent | `scoring.ts#landMarketValueCents`, `#contractedLeaseRentCents` | source-verified |
| Buy/sell post once; sale removes parcel+field | `leases.ts:893–918`, `1196–1281` | source-verified |
| Acquired field lacks `parcelFeatures` | `leases.ts:984–995` | source-verified (F1) |
| Lease-only window opens day 250 | `land-auctions/auctions.json#auction_irrigated_rent` | source-verified (F4) |

**Findings:** F1 (High), F2 (High), F3 (Medium), F4 (Medium).
