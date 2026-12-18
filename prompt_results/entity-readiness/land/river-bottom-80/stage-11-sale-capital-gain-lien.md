# Stage 11 — Sale, capital gain and lien

**Stage verdict: Fully functional** (source-verified). `sell_land` honours the lien guard, derives quote/basis/gain/net cash from persisted state, releases the mortgage, removes the parcel and fields from NAV, and cannot sell the parcel twice. Tax reclassification is marker-guarded so the gain posts once.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `sell_land` (leases, order 29.2, `M/A/E`) | Generated/hand-written schema accepts `parcelId`/`parcel_id`; caller `salePriceCents`/`costBasisCents` echoed as `ignoredArgs` | Guards lien, crop stand, ownership, then posts one balanced ledger entry and removes parcel + fields | `tools/registry/leases.ts#leasesToolEntries` (1041–1268) | source-verified |
| Reachable | owned parcel only | `held.tenure !== 'owned'` → `VALIDATION_ERROR`; `lienSaleGuard` must allow | `river_bottom_80` must first be bought (stage 2); a live growing stand blocks sale with `CROP_STAND_BLOCKS_SALE` + `terminate_crop`/`harvest_field` | `leases.ts:1054–1117` | source-verified |
| Executed | lien guard | `lienSaleGuard(programsState.applications, parcelId)` → `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` | Refusal returns input state unchanged; marker `COVENANT_COLLATERAL_SALE_MARKER` written by `withCovenantMarker` in the guarded path | `leases.ts:1059–1073`; `engine/lender.ts#lienSaleGuard`; `engine/covenant-markers.ts` | source-verified |
| Effective | state-derived economics | `parcelSaleQuoteCents` (market value or basis), `revaluedLandQuoteCents` (bounded 3%/yr, ≤10 yr), `parcelCostBasisCents` (includes closing), `parcelCapitalGainCents` (floor 0), `parcelSaleNetCashCents` (less closing) | `salePriceCents`, `basis`, `gain`, `netCash`, mortgage payoff all from persisted parcel/ledger | `engine/parcel-transfers.ts:110–151`; `leases.ts:1131–1179` | source-verified |
| Effective | NAV removal | `computeNav#landMarketValueCents` counts only owned parcels still present | Sale filters parcel from `state.land.parcels` and fields from `state.fields`; land NAV drops once | `leases.ts:1262–1267`; `scoring.ts:1505–1516` | source-verified |
| Settled | ledger once | One `postLedgerEntry`: cash debit/credit of net proceeds, `professional_fees` debit closing, `term_loan` debit mortgage payoff, `land` credit book basis, `other_income` credit gain | Balanced; `finance.cashCents` from ledger; term loans filtered by paid ids | `leases.ts:1196–1261`; `ledger.ts#postLedgerEntry` | source-verified |
| Settled | tax reclassification | `tax.ts#applyPendingLandSaleGains` reclassifies the recorded `other_income` gain to `CAPITAL_GAINS` via `postLandSaleGain`, guarded by `LAND_SALE_TAX_PREFIX` + posting marker | Re-filing is a no-op; gain not double-posted; basis missing → ordinary income + notice | `engine/tax.ts:1108–1169, 1408–1455`; `lat.md/tool-catalog.md` | source-verified |
| Repeatable | cannot sell twice | After sale parcel absent → second `sell_land` returns `UNKNOWN_PARCEL`; no partial write | Non-destructive guard paths; CRP election cleared with the parcel | `leases.ts:1054–1057, 1180–1195` | source-verified |

## Complete trace

- `sell_land` first calls `lienSaleGuard`; a pledged parcel is refused with `SALE_REQUIRES_LIEN_RELEASE`, naming `pay_off_lien`/`release_lien` (matching `finance.md#lender.ts`). Tenure must be owned; a live growing stand blocks with an enabling tool. Caller price/basis keys are echoed in `ignoredArgs` and never read.
- Economics are engine-owned: `parcelSaleQuoteCents` prefers persisted `marketValueCents`, `revaluedLandQuoteCents` bounds the annual mark, `parcelCostBasisCents` includes purchase closing costs, `parcelCapitalGainCents` floors at 0, `parcelSaleNetCashCents` deducts sale closing. Mortgage loans on the parcel are paid off and removed from `finance.termLoans`.
- A single balanced ledger entry posts cash/net, closing fees, mortgage payoff, land basis credit and the capital-gain `other_income` credit. The parcel and its fields are removed, so `computeNav#landMarketValueCents` no longer counts it; the tax pass reclassifies the gain once via a persisted marker, preventing a second posting at filing.
- `forcedLiquidationBreakdown` applies the published `land: 0.9` haircut in the forced basis; `computeDetailedNav`/`reconcileNavBreakdown` keep the buckets summing to the whole. Invariant checks (`assertLedgerBalanced`, `assertLand`) hold after the removal.

## Findings for this stage

None. `SALE_REQUIRES_LIEN_RELEASE`, once-only posting, capital-gain flooring, mortgage payoff and NAV removal are all live from current source.
