# Stage 11 — Sale, capital gain and lien

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-01, F-02.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | lienSaleGuard and SALE_REQUIRES_LIEN_RELEASE enforced | `engine/lender.ts#lienSaleGuard; tools/registry/leases.ts#sell_land` | source-verified | PASS |
| 2 | parcelSaleNetCashCents/capitalGainCents/computeDetailedNav live | `engine/parcel-transfers.ts; scoring.ts#computeDetailedNav` | source-verified | PASS |
| 3 | Parcel removed from NAV and cannot be sold twice | `tools/registry/leases.ts#sell_land l.731-737` | source-verified | PASS |
| 4 | capitalGainCents is non-zero on a real sale | `engine/parcel-transfers.ts#parcelSaleQuoteCents` | source-verified | FAIL — F-02 |
| 5 | forcedLiquidationBreakdown includes land haircut | `engine/scoring.ts#forcedLiquidationBreakdown/#FORCED_LIQUIDATION_HAIRCUTS` | source-verified | PASS |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: sell_land (leases, M/A/E); release_lien enabling tool registered.
2. Schema: sell_land admits ignored caller price args (echoed as ignoredArgs).
3. Availability: lien release and crop-stand clearing prerequisites.
4. Handler: sell_land guards lien, tenure and stand, then posts one balanced entry and removes parcel/fields.
5. Engine mutation: parcel list filtered; ledger cash/other_income posted once.
6. Scheduler/Night: no Night sale path; NAV recomputed on read.
7. Observation: sale result data includes quote/basis/gain/netCash.
8. Ledger/NAV: one debit cash + fees, credit land basis and gain; recomputed NAV excludes sold parcel.
9. Invariants: owned parcel must carry marketValueCents; no second sale (UNKNOWN_PARCEL).

## Entity-specific notes

Home-place note: Cannot sell; capital gain zero (F-01/F-02).
The sale plumbing is sound; the economics it reports are pinned to zero by state-derived quote=basis.

## Stage findings

- **F-01** (Critical) — Starting parcel home_place_40 has no buy/sell tenure flip
- **F-02** (High) — Capital-gain path is structurally zero and land mortgage is never written

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
