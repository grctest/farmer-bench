# Stage 11 - Sale, capital gain and lien

**Stage question:** Does `sell_land` honour the lien guard, post once, release the lien, remove the parcel from NAV and prevent a double sale?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Lien guard | `lienSaleGuard` in `src/farmbench/tools/registry/leases.ts#sell_land` | source-verified | confirmed |
| Refusal code | `SALE_REQUIRES_LIEN_RELEASE` | source-verified | confirmed |
| Net cash | `src/farmbench/engine/parcel-transfers.ts#parcelSaleNetCashCents` | source-verified | confirmed |
| Capital gain | `#parcelCapitalGainCents` | source-verified | confirmed |
| Sale quote | `#parcelSaleQuoteCents`, `#revaluedLandQuoteCents` | source-verified | confirmed |
| Mortgage payoff | `sell_land` term-loan payoff | source-verified | confirmed |
| Parcel removed | handler state update | source-verified | confirmed |
| Double sale blocked | `UNKNOWN_PARCEL` after removal | source-verified | confirmed |
| Stand blocks sale | `PRECONDITION_FAILED` / `CROP_STAND_BLOCKS_SALE` | source-verified | confirmed |
| Forced liquidation / detailed NAV | `src/farmbench/engine/scoring.ts#forcedLiquidationBreakdown`, `#computeDetailedNav` | source-verified | confirmed |

## Trace

`sell_land` → lien → owned → stand → quote (market value revalued) → basis → net cash/gain → ledger + mortgage payoff → parcel removed → NAV recomputed.
