# Stage 11 — Sale, capital gain and lien (`hill_quarter_160`)

**Stage verdict: Fully functional.** `sell_land` guards a live lien, recomputes quote/basis/gain/net cash from persisted state, posts one balanced ledger entry, releases any parcel mortgage, and removes both parcel and field so a second sale is impossible. `computeNav` and `forcedLiquidationBreakdown` consume the same land basis.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` with enabling tool | source-verified | `engine/lender.ts#lienSaleGuard:844`; `leases.ts#sell_land:1059-1072` |
| `parcelSaleNetCashCents`, `parcelCapitalGainCents` bounded ≥0, caller keys ignored | source-verified | `parcel-transfers.ts:91-102,146-151`; `leases.ts:1081-1089,1166-1171` |
| One ledger entry posts cash, fees, mortgage payoff, land credit, gain credit | source-verified | `leases.ts:1196-1242` |
| Parcel and field removed; mortgage loans filtered out | source-verified | `leases.ts:1243-1281` |
| `forcedLiquidationBreakdown`/`computeDetailedNav` share NAV fold | source-verified | `scoring.ts#navCore:1021-1038`, `#forcedLiquidationBreakdown:1370`, `#computeDetailedNav:1922` |

## Complete trace

- **Public tool/action + exact schema.** `sell_land` (domain `leases`, phase `M/A/E`, order 29.2) accepts `parcelId`/`parcel_id`; `salePriceCents`/`costBasisCents` (and snake_case) are accepted by the boundary vocabulary but echoed in `ignoredArgs` and never read (`leases.ts:1081-1089,1299-1303`). Single registration, no prerequisite.
- **Registration and availability predicate.** `isAgentAdmitted` passes; dry-run injected for `leases`. `lienSaleGuard` runs in-handler before pricing so a refused sale posts nothing.
- **Handler.** Unknown parcel → `UNKNOWN_PARCEL`; lien → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` from the guard (default `release_lien`, and the design doc notes `pay_off_lien` before release); non-owned → `VALIDATION_ERROR`; live crop stand → `PRECONDITION_FAILED` with `CROP_STAND_BLOCKS_SALE`, `enablingTool: 'terminate_crop'`, alternative `harvest_field` (`leases.ts:1056-1117`). `pricingInput` uses `held.marketValueCents`, catalog per-acre price and held acres; `bookQuoteCents`, `revaluedLandQuoteCents`, `costBasisCents`, `capitalGainCents`, `closingCostsCents`, `netCashCents` all engine-derived (`leases.ts:1131-1171`).
- **Engine mutation.** `postLedgerEntry` debits cash (or credits on negative proceeds), debits `professional_fees`, debits `term_loan` for mortgage payoff, credits `land` at `bookBasisCents = min(costBasis, salePrice)` and credits `other_income` for any bounded gain. State removes the parcel from `land.parcels`, removes every field with that `parcelId`, clears the CRP election if present and drops the CRP conservation restriction from any lease (`leases.ts:1196-1281`). A second `sell_land` returns `UNKNOWN_PARCEL`.
- **Scheduler/Night caller.** None at sale time; the resulting cash/ledger feeds Night covenant and tax passes.
- **Persisted state and invariants.** `state.ledger`, `finance.cashCents`, `finance.termLoans`, `land.parcels`, `fields`, `leases.agreements`, `programsState.applications`. `assertStateInvariants` validates ledger balance and parcel ownership; `assertLand` requires owned parcels to have market value (no owned parcel remains for the sold id).
- **Observation/alert.** `code: 'OK'` returns `salePriceCents`, `costBasisCents`, `capitalGainCents`, `closingCostsCents`, `netCashCents`, `mortgagePayoffCents`, `cashProceedsCents`, `priceSource: 'engine_quote'`, `basisSource: 'parcel_state'`, `callerPricing.status` and `ignoredArgs` (`leases.ts:1283-1305`), so the agent can verify no caller label was used.
- **Ledger/NAV settlement.** Land asset disappears from `landMarketValueCents` (`scoring.ts:1505-1516`); soil-quality bucket loses the field. `navCore` folds raw sums through `RAW_HAIRCUTS` and `forcedLiquidationBreakdown` through `FORCED_LIQUIDATION_HAIRCUTS` from the same `collectRawSums` (`scoring.ts:1021-1038,1054-1083,1370`), so holding and liquidation bases share the land valuation.
- **Exact symbols.** `lender.ts#lienSaleGuard`; `parcel-transfers.ts#parcelSaleQuoteCents`, `#parcelCostBasisCents`, `#parcelCapitalGainCents`, `#parcelSaleNetCashCents`, `#parcelClosingCostsCents`; `leases.ts#sell_land:1044-1308`; `scoring.ts#navCore`, `#landMarketValueCents`, `#forcedLiquidationBreakdown`, `#computeDetailedNav`.

## Notes

- The sale removes the field outright, so soil history, zones, tile and drainage for this parcel are gone on a later re-purchase; that is a fresh asset, not a persistence failure. Repeatability within a held parcel is covered in Stage 12.
- `recordPurchaseBasis` writes a basis under `landBasisKey(parcel.id)` at purchase but the sale handler does not delete that funds key. A later re-purchase overwrites it, so no double gain is observable in this loop; it is a stale-key cleanup nicety, not raised as a finding.
- `sell_land` checks the lien but does not itself post a lien release; by design a sale with an active pledge is refused, so there is no lien to release on a successful sale (`land-water.md:15`).
