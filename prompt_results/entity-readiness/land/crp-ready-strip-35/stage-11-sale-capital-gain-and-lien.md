# Stage — Sale, capital gain and lien — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| lienSaleGuard / SALE_REQUIRES_LIEN_RELEASE | SV | `registry/leases.ts:774-787; lender.ts#lienSaleGuard` | PASS |
| parcelSaleNetCashCents / capitalGain / detailed NAV | SV | `parcel-transfers.ts:94,149; scoring.ts#computeDetailedNav` | PASS |
| forcedLiquidationBreakdown live | SV | `scoring.ts / financial-lifecycle.ts` | PASS |
| Single posting, lien released, no double sale | SV | `registry/leases.ts:888-955 + parcel removal at 927-932` | PASS |

## Complete trace

- **Tool**: `sell_land` (registry/leases.ts:759), `release_lien` enabling tool.
- **Schema**: salePriceCents/costBasisCents are accepted then echoed in ignoredArgs and never used.
- **Availability**: Blocked while a live annual crop stand occupies the parcel (CROP_STAND_BLOCKS_SALE) or a lien is active.
- **Handler**: Lien guard, stand guard, engine quote and basis, one ledger entry, then parcel/field removal.
- **Mutation**: `tenure` removed with the parcel; a second sale returns UNKNOWN_PARCEL.
- **Night**: NAV and obligations recomputed by Night settlement after the sale.
- **State**: Basis and mortgage removed with the parcel; invariants reject duplicate ids.
- **Observation**: Response discloses salePriceCents, capitalGainCents, netCashCents, ignoredArgs, callerPricing.status.
- **Ledger**: One postLedgerEntry: cash debit, professional_fees debit, land credit, other_income credit for the gain.

## Open findings for this stage

- `L-03` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `lease-engine.ts`. No dispatcher probe, live provider, `bun test` or full suite was run.
