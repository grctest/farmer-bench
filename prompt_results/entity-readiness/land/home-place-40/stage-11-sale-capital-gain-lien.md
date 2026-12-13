# Stage 11 - Sale, capital gain and lien

**Stage question:** Does `sell_land` honour the lien guard, post once, release the mortgage, remove the parcel from NAV and prevent a double sale?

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
| Lien guard | `src/farmbench/engine/lien.ts` `lienSaleGuard` (imported in `registry/leases.ts#sell_land`) | source-verified | confirmed |
| Refusal code | `SALE_REQUIRES_LIEN_RELEASE` with enabling tool | source-verified | confirmed |
| Net cash | `src/farmbench/engine/parcel-transfers.ts#parcelSaleNetCashCents` (quote − 2% closing) | source-verified | confirmed |
| Capital gain | `#parcelCapitalGainCents` (`max(0, sale − basis)`) posted to other_income | source-verified | confirmed |
| Sale quote is bounded revaluation of market value | `#revaluedLandQuoteCents` (3%/yr, 10-year cap) | source-verified | confirmed |
| Mortgage payoff | `sell_land` finds land mortgage loans, pays them off, returns `termLoanIds` | source-verified | confirmed |
| Parcel removed from state and NAV | handler removes the parcel from `state.land.parcels`; NAV reads only present parcels | source-verified | confirmed |
| Double sale prevented | parcel no longer held → `UNKNOWN_PARCEL` | source-verified | confirmed |
| Growing stand blocks sale | `PRECONDITION_FAILED` with `CROP_STAND_BLOCKS_SALE` and enabling tools | source-verified | confirmed |
| Caller price/basis ignored | `ignoredArgs` | source-verified | confirmed |
| Forced liquidation uses the same basis | `src/farmbench/engine/scoring.ts#forcedLiquidationBreakdown`, `#computeDetailedNav` | source-verified | confirmed |

## Trace

`sell_land` → lien guard → owned-tenure guard → stand guard → quote from market value revalued → basis from purchase price or market value → net cash and gain → ledger (cash debit, land credit, gain to other_income, mortgage payoff) → parcel removed → NAV recomputed without it.

## Gaps

- The capital gain is bounded by the 3%/yr revaluation, so a sale cannot realize a speculative jump; that is documented behaviour, not a defect. For a leased parcel the tool refuses (only owned can be sold), which is correct.
