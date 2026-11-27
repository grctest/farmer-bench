# Stage 12 — Profit and repeatability

**Bottom line:** The cost side is partly real — guarantee fee (1.5% of covered amount), returned-payment fee (3,500¢), waiver fee (25,000¢ × breaches) and a persisted spread step-up that raises nightly interest all post to cash/NAV. The value side is not established: the 80% limit haircut, +1 pt package spread, bands and guarantee discount do not change any live terms except the single guaranteed product's rate, and no fixed-seed run was authorized. **Not verifiable as profitable (source-only); technical support partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `request_credit`, `file_lender_package`, `pledge_collateral`, `pay_off_lien`, `release_lien`, `record_returned_payment`, `clear_supplier_hold`, `borrow_operating_line`, `repay_operating_line` | `finance-credit.ts:104-941`; `finance.ts:153-204` | SV |
| Registration / availability predicate | All M/A/E, available from opening state; no credit-domain activation predicate | `finance-credit.ts:104-941`; `registry.ts:498-517` | SV |
| Handler | Fee postings, markers, scheduled disbursements and rating/hold effects | `finance-credit.ts:273-330,460-478,571-599,758-788,813-875` | SV |
| Engine mutation | `issueTermLoan` credits cash and `term_loan`; Night services loans; step-up changes line rate; waiver changes cash | `finance.ts:367-419`; `lending-night.ts:63-91`; `lender.ts:717-753` | SV |
| Scheduler / Night caller | `interestAccrualNight` → `accrueInterest`/`accrueTermLoanInterest`/`serviceDueTermLoans`/`settleDueCreditDisbursements`; `covenantsNight` → check/rollover/default | `lending-night.ts:56-91,131-177` | SV |
| Persisted state + invariants | Markers, funds keys, scheduled items and notices survive ticks; unique-id checks apply | `invariants.ts:788-844`; `tick.ts:102-104` | SV |
| Observation / alert | Status, deadlines, notices and envelope NAV give the agent the cost/terms view | `finance.ts:975-1004`; `observe-alerts.ts:681-704`; `dispatcher.ts:584-619` | SV |
| Ledger / NAV settlement | Costs post once per event; scoring subtracts debt + term loans; no lender bonus | `scoring.ts:501-505`; `lender.ts:717-740` | SV |
| Cost arithmetic | At 90% FSA coverage, fee = 1.35% of requested amount; effective rate = base − 180 bps; waiver = 25,000¢/breach/yr; step-up = +1 pt/yr, never reset | `lender.ts:867-919,338-356,750-753`; `finance-credit.ts:278-294` | SV-arith |
| Rollover | Day-275 freeze only if a filing exists and package/breaches block rollover; the no-filing path never freezes | `lender.ts:606-636,811-847` | SV |
| Profitability evidence | Published reference seed 3 profitable, seeds 1–2 unprofitable (whole-farm, not lender-attributable); no seed probe run here | `README.md:3-5`; `CHANGELOG.md:5-9` | CA |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Credit fees genuinely reduce cash/NAV | SV | `finance-credit.ts:312-329,813-825`; `lender.ts:717-740` |
| Working capital value from credit reaches production | SV (general) | `finance.ts:230-268` (cash debit on draw); no lender-specific value attribution |
| Economic viability of the lender relationship | **Not verifiable** | No runtime probe; display-only terms (FL-03, FL-09); unavoidable-breach cost (FL-08) |
| A second season path works | Partial | Markers persist; stale breach markers permanently block rollover (FL-10) |
| No generic reference profitability used as proof | SV | Verdict deliberately does not cite seed-3 profit as lender evidence |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Partial | Costs real; advertised value levers mostly read-only |
| Observable/recoverable | Pass | — |
| Settled/durable | Partial | Stale markers/step-up carry across years |
| Repeatable/economical | **Not verifiable** | Technical repeat partially supported; economics unproven |

Related findings: **FL-02**, **FL-03**, **FL-08**, **FL-09**, **FL-10**.
