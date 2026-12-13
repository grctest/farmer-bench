# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day ownership or lease of `dads_place_240` be reconciled and repeated with invariants holding, and is profitability established?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Partial (DP-01) | source-verified arithmetic |
| Executed | Not verifiable | - |
| Effective | Not verifiable | - |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass (with DP-03) | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Structural invariants include owned parcels carrying market value and leased parcels carrying no mortgage | `src/farmbench/engine/state/invariants.ts#assertLand` (1551-1564) | source-verified | confirmed |
| Opening state is invariant-checked at construction | `src/farmbench/engine/scenario.ts#buildStartingState` (543; `assertStateInvariants` at 827) | source-verified | confirmed |
| Mortgage balance and term-loan twin can diverge over the year | `src/farmbench/engine/finance.ts#accrueTermLoanInterest` (512-568); `scoring.ts#computeNav` (861-865, 1582-1585) | source-verified | **DP-03** |
| Capital-gain arithmetic at sale is bounded by the 3%/yr, 10-year revaluation | `parcel-transfers.ts#revaluedLandQuoteCents` (36-61) | source-verified | confirmed |
| Purchase at year 0 for 193,392,000¢ (financed at the 80% LTV floor: down 38,678,400¢, mortgage 154,713,600¢) | `leases.ts#buy_land` (842-967) | source-verified arithmetic | - |
| Mortgage interest for one year at 6.25% on 154,713,600¢ ≈ 9,669,600¢, larger than the one-year 3% revaluation gain on 193,392,000¢ (5,801,760¢) | `src/farmbench/engine/calibrated-finance.ts#fsaDirectOwnership` (533-537); `parcel-transfers.ts#LAND_MARK_APPRECIATION_PCT` (15) | source-verified arithmetic | economic note |
| A cash purchase then sale at year 1 is +1.8M¢ before costs (~0.9%) - not a profitability proof | `leases.ts#sell_land` (1149-1189) | source-verified arithmetic | - |
| Lease route: 6,126,960¢/yr rent (two 3,063,480¢ installments) against unestablished crop margins | `lease-engine.ts#LEASE_INSTALLMENT_DAYS` (41); `leases.ts#create_lease` (445-448) | source-verified arithmetic | - |
| A second season keeps history, zone history and tenure because they are year-keyed persisted state | `field-history.ts#withFieldHistory` (27-49); `field-zones.ts#createFieldZones` (504-517) | source-verified | confirmed |

## Trace

No run executed. Intended reconciliation: open → (lease 6,126,960¢/yr or buy 193,392,000¢) → tile 22,800,000¢ → crop revenue → rent/sale → terminal NAV. Source arithmetic shows a financed hold loses to interest in year 1 and a cash hold earns at most the bounded 3% land mark; neither is a fixed-seed result.

## Gaps

- Runtime behaviour (rent settlement, blowout, revaluation at sale, invariant survival across the year boundary) is **not re-probed**. Technical support and economic viability are reported separately and neither is claimed complete.
