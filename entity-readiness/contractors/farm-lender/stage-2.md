# Stage 2 — What it actually does versus what it only records

**Bottom line:** Pledges, lien releases, guarantee fees, waiver fees, returned-payment fees, operating-line freezes and covenant step-ups are real state/ledger mutations with downstream consumers. The three headline "terms" — the 80% limit haircut, the +1 pt incomplete-package spread and the four standing bands — are computed only inside `get_lender_status` and never change a draw limit, interest rate or sale eligibility. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `file_lender_package(documents)`, `pledge_collateral(collateralId)`, `pay_off_lien(collateralId)`, `release_lien(collateralId)`, `request_credit(product, amountCents)` | `tools/registry/finance-credit.ts:437-941` | SV |
| Registration / availability predicate | M/A/E finance entries, no state predicate | `tools/registry.ts:498-517`; `finance-credit.ts:104-941` | SV |
| Handler | Package writes `lender_doc:<doc>`; pledge writes `collateral_pledge:<id>` and a state-derived `collateral_value:<id>`; payoff writes `lender_payoff:<id>`; release writes `lien_release:<id>`; request schedules a disbursement and may post the guarantee fee | `finance-credit.ts:443-479,534-612,624-690,702-796,114-431` | SV |
| Engine mutation | `lenderPackageStatus` reads filed docs; `checkLenderCovenants` posts the waiver and step-up; `lienSaleGuard` refuses a pledged sale; `borrowOperatingLine` sizes draws with pledged headroom | `engine/lender.ts:86-94,689-804,562-592`; `engine/credit.ts:699-707`; `engine/finance.ts:230-268` | SV |
| Scheduler / Night caller | `covenantsNight` → `checkLenderCovenants` + `rolloverOperatingLine`; `interestAccrualNight` applies the persisted step-up to the line rate | `engine/finance/lending-night.ts:56-91,131-177` | SV |
| Persisted state + invariants | `operatingLineLimit` is never called outside the read tool; the computed `limitCents`/`spreadPts` are not written to `finance.operatingLineCents` or any funds key | `tools/registry/finance.ts:947-957`; grep of `operatingLineLimit` callers | SV |
| Observation / alert | Status displays `package`, `lineLimit`, `rollover`, `standingBand`, `covenants`; alerts name `get_lender_status` | `finance.ts:975-1004`; `engine/observe-alerts.ts:681-704,1510-1534` | SV |
| Ledger / NAV settlement | Guarantee fee 150 bps on the guaranteed share posts once; waiver 25,000¢ × breach count posts once per year; returned payment 3,500¢ posts each call | `finance-credit.ts:282-330,717-766,812-825`; `lender.ts:338-356` | SV |
| Display-only economics | `INCOMPLETE_PACKAGE_LIMIT_PCT` (0.8) and `INCOMPLETE_PACKAGE_SPREAD_PTS` (1) feed only `operatingLineLimit`, called only by `get_lender_status`; `GUARANTEE_RATE_DISCOUNT_BPS` is returned in a readout but the applied `rateBps` comes from `effectiveRateBps` only for the one `government_guaranteed` product | `lender.ts:29-33,213-233,867-919`; `finance.ts:947-990`; `finance-credit.ts:278-294` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Pledge blocks sale until release | SV | `lender.ts:562-592`; guard call sites in `markets.ts`, `market-channels.ts`, `machinery.ts`, etc. |
| Breach posts a real fee and sets a real step-up | SV | `lender.ts:712-767`; `lending-night.ts:66-74` |
| Incomplete package really changes a live limit | **Fails** | `operatingLineLimit` has one caller, a read-only tool (`finance.ts:947-957`) |
| Review window changes terms | **Fails** | `lenderReviewWindowOpen` has one caller, `finance.ts:984` |
| Standing band changes price/terms | **Fails** | `lenderStandingBand` reached only via `lenderReadoutExtras` → `finance.ts:960-990` |
| Package/pledge markers survive ticks | SV | `withApplications` at `lender.ts:638-650`; `runTick` invariant check at `tick.ts:102-104` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Handlers mutate real state |
| Effective | Partial | Real gates/fees coexist with display-only terms (FL-03, FL-09) |
| Observable/recoverable | Pass | Rich status view |
| Settled/durable | Pass | Ledger and markers persist |
| Repeatable/economical | Partial | Economic value of the advertised terms cannot be realised |

Related findings: **FL-03**, **FL-04**, **FL-09**.
