# Stage 11 — Sale, capital gain and lien

**Stage verdict: Fully functional.** `sell_land` honours the lien guard, uses state-derived quotes and basis, posts once, releases the parcel from NAV and cannot be sold twice.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tool / schema:** `sell_land` (leases, M/A/E, order 29.2) accepts `parcelId`/`parcel_id`, ignores `salePriceCents`/`sale_price_cents`/`costBasisCents`/`cost_basis_cents` (echoed in `ignoredArgs`).
- **Registration / reachability:** single registration; `availableToolsForState` phase M/A/E; requires an owned, unliened parcel without a growing crop stand.
- **Handler / engine:** `lienSaleGuard` (`leases.ts:1059`) refuses with `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: pay_off_lien`/`release_lien`; owned-tenure check (1074); growing-stand block with `CROP_STAND_BLOCKS_SALE`, `terminate_crop`/`harvest_field` alternatives (1090–1116).
- **Economics (state-derived):** `parcelSaleQuoteCents` → `revaluedLandQuoteCents` (bounded 3%/yr mark from recorded basis) → `parcelCostBasisCents` (purchase price + 2% closing, falling back to market value) → `parcelCapitalGainCents` (floored at zero) → `parcelClosingCostsCents` (2%) → `parcelSaleNetCashCents` (1137–1172).
- **Ledger / settlement:** one balanced entry (cash debit/credit, `professional_fees` debit, `term_loan` debit for mortgage payoff, `land` credit at book basis, `other_income` credit for gain) — `leases.ts:1196–1242`; `finance.cashCents` from `accountBalanceCents`; remaining term loans filtered by paid ids.
- **Persisted state / NAV:** parcel and all its fields removed from state (1262–1267), so NAV's `landMarketValueCents` no longer counts it and a second sale returns `UNKNOWN_PARCEL`. CRP election/duty cleared with the parcel.
- **Tax:** `tax.ts#applyPendingLandSaleGains` (1408) reads the persisted `Sell land ` posting, derives basis/gain from ledger legs, and calls `postLandSaleGain` guarded by `LAND_SALE_TAX_PREFIX` once marker; no second cash credit, re-file is a no-op.
- **Observation / recovery:** result reports `priceSource: 'engine_quote'`, `basisSource: 'parcel_state'`, `capitalGainCents`, `netCashCents`, `callerPricing.status` and `clearedStands`; lien refusal names both enabling tools.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Lien guard and specific enabling tools | `leases.ts:1059–1073`; `lender.ts#lienSaleGuard` | source-verified |
| State-derived quote/basis/gain/net and ignored caller price | `parcel-transfers.ts#parcelSaleQuoteCents/#parcelCostBasisCents/#parcelCapitalGainCents/#parcelSaleNetCashCents`; `leases.ts:1131–1172` | source-verified |
| Single posting, parcel+field removal, no double sale | `leases.ts:1196–1306` | source-verified |
| Capital-gain tax once marker | `tax.ts#applyPendingLandSaleGains/#postLandSaleGain` | source-verified |

**Findings:** none specific to this stage.
