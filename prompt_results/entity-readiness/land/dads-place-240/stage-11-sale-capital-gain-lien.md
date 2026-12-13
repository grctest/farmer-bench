# Stage 11 - Sale, capital gain and lien

**Stage question:** Does `sell_land` honour the lien guard, post net cash once, release the mortgage, remove the parcel from NAV and forbid a second sale?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass (basis caveat DP-06) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| The lien guard runs first and refuses with `SALE_REQUIRES_LIEN_RELEASE` plus `pay_off_lien`/`release_lien` | `src/farmbench/tools/registry/leases.ts#sell_land` (1077-1091); `src/farmbench/engine/lender.ts#lienSaleGuard`; tools `finance-credit.ts` (895-1000, 1420) | source-verified | confirmed |
| Only owned parcels sell | `#sell_land` (1092-1098) | source-verified | confirmed |
| A live annual stand blocks the sale with an enabling tool | `#sell_land` (1108-1135) | source-verified | confirmed |
| Quote = revalued book value; net cash = quote - 2% closing | `#sell_land` (1149-1189); `parcel-transfers.ts#parcelSaleNetCashCents` (149-154), `#revaluedLandQuoteCents` (36-61) | source-verified | confirmed |
| Capital gain = max(0, sale - basis) posted to other_income; tax at filing is guarded once | `#sell_land` (1184-1187, 1250-1258); `src/farmbench/tools/registry/finance-tax.ts#postFilingLandSaleGains`; `src/farmbench/engine/tax.ts#LAND_SALE_TAX_PREFIX` | source-verified | confirmed |
| Mortgage is paid off from the parcel's term loans and cash proceeds net it out | `#sell_land` (1191-1197, 1236-1244, 1261-1274); `lender.ts#landMortgageLoans` (767-775) | source-verified | confirmed |
| The parcel and its fields leave state, so a second sale returns `UNKNOWN_PARCEL` | `#sell_land` (1071-1075, 1280-1285) | source-verified | confirmed |
| Ledger balances: debits (cash proceeds, closing, payoff) = credits (land book basis, gain) | `#sell_land` (1214-1260) | source-verified | confirmed |
| Forced basis marks land at 0.9 while holding is par | `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (1084-1110), `#forcedLiquidationBreakdown` (1399), `#computeDetailedNav` (1950) | source-verified | confirmed |
| Basis prefers catalog list price over the recorded purchase basis | `parcel-transfers.ts#parcelCostBasisCents` (113-136); `#sell_land` (1146-1172) | source-verified | **DP-06** |

## Trace

`sell_land{parcelId:'dads_place_240'}` → lien guard → owned → no blocking stand → quote = revalued market value → basis = catalog price + closing → gain → closing 2% → net cash → mortgage payoff → ledger → parcel/fields removed → NAV land drops, obligations drop by the parcel mortgage → second call `UNKNOWN_PARCEL`.

## Gaps

- **DP-06:** the capital gain uses catalog list price rather than the recorded basis, understating gain on any discounted acquisition.
