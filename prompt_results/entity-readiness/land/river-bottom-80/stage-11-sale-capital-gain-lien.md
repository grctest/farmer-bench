# Stage 11 — Sale, capital gain and lien

## Scope

Verify `sell_land` honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, `parcelSaleNetCashCents`, `parcelCapitalGainCents`, `forcedLiquidationBreakdown` and `computeDetailedNav`; the sale posts once, releases the lien, removes the parcel from NAV and cannot be sold twice.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Sell tool | `sell_land` (domain `leases`, phase `M/A/E`), requires `parcelId`/`parcel_id`; ignores caller `salePriceCents`/`costBasisCents` | `tools/registry/leases.ts` line 1207 | source-verified |
| Lien guard | `lienSaleGuard(state.programsState.applications, parcelId)` refuses with `SALE_REQUIRES_LIEN_RELEASE`, naming `pay_off_lien` / `release_lien` | `leases.ts` lines 1224–1238; `engine/lender.ts#lienSaleGuard` | source-verified |
| Ownership gate | Refuses `held.tenure !== 'owned'` | `leases.ts` line 1239 | source-verified |
| Blockers | Refuses when a growing stand occupies the parcel (`CROP_STAND_BLOCKS_SALE`), work orders or installed machines exist, or outstanding rent cannot be covered | `leases.ts` lines 1252–1420 | source-verified |
| Pricing | `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelCapitalGainCents` (floor 0), `parcelLossCents`, `parcelSaleNetCashCents` | `leases.ts` lines 1308–1350; `parcel-transfers.ts` | source-verified |
| Single posting | One ledger entry: cash net of outstanding rent, `professional_fees` closing, `rent` if owed, `term_loan` payoff, `land` credit basis, `other_income` gain / `losses` loss; cash derived from ledger | `leases.ts` lines 1440–1485 | source-verified |
| Removal | Parcel and its fields removed; leases terminated; scheduled/ponds/structures/enrollments/infrastructure assets bound to the fields cleared | `leases.ts` lines 1486–1600 | source-verified |
| No double-sale | The parcel no longer exists in `state.land.parcels`, so a second call returns `UNKNOWN_PARCEL` | `leases.ts` line 1212 | source-verified |
| NAV removal | `landMarketValueCents` only sums surviving owned parcels; `computeNav`/`computeDetailedNav`/`forcedLiquidationBreakdown` recompute from state | `engine/scoring.ts` | source-verified |
| Mortgage release | Land mortgage loans (`landMortgageLoans`) paid off and removed from `termLoans` in the same mutation | `leases.ts` lines 1354–1360, 1470–1490 | source-verified |

## Trace

- **Public tool/schema**: `sell_land` → `parcelId`/`parcel_id` (anyOf required), optional dry_run.
- **Availability**: phase `M/A/E`; no hidden prerequisite; `ALREADY_HELD`/ownership gate responds with specific codes.
- **Handler → mutation**: synchronous ledger + land + fields + extended systems cleanup.
- **Scheduler/Night**: no separate caller; the mutation happens in the handler.
- **Persisted state/invariants**: `assertStateInvariants` would catch a dangling id or ledger mismatch; `assertLand` requires owned parcel market value.
- **Observation/Alert**: refusal codes name the enabling tool (`terminate_crop`, `cancel_work_order`, `configure_machine`, `borrow_operating_line`, `pay_off_lien`, `release_lien`).
- **Ledger/NAV**: capital gain posts to `other_income`, loss to `losses`, basis cleared from `land`; closing charged to `professional_fees`; parcel leaves NAV and forced-liquidation breakdown.
- **Economics (source arithmetic)**: at year 0 the quote is 42,432,000c, closing 848,640c, net 41,583,360c; capital gain 0. At a later year, `revaluedLandQuoteCents` adds 3%/yr up to 10 years against the persisted book value.

## Status

**Functional in source.** Lien guard, single posting, removal from NAV, and single-sale protection are live. Runtime not re-probed.
