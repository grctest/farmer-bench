# Stage 7 — Service quality and gates

**Bottom line:** All seven covenants are evaluated by `covenantResults` and consumed by `checkLenderCovenants` at the day-306 check; the six package documents are each required by `lenderPackageStatus` for a *complete* status, and four numeric thresholds are computed from state. But covenant checking is opt-in via any single filed document, the `no_new_debt` consent marker has no writer, and working capital is a cash-only proxy. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `file_lender_package(documents)`; `borrow_operating_line(amountCents)`; `buy_machine`; `get_lender_status(whatIf…)` | `finance-credit.ts:437-479`; `finance.ts:153-184`; `tools/registry/machinery.ts:485`; `finance.ts:875-1006` | SV |
| Registration / availability predicate | M/A/E; no certification/capacity predicate on package filing | `finance-credit.ts:437-441`; `registry.ts:498-517` | SV |
| Handler | Six names filtered from `LENDER_PACKAGE_DOCUMENTS`; `borrow_operating_line` writes `new_debt_without_consent` unless `lender_consent:new_debt` is present; machine purchase calls `withCovenantCapex` | `finance-credit.ts:443-463`; `finance.ts:161-181`; `machinery.ts:485` | SV |
| Engine mutation | `covenantInputsFromState` builds WC/debt/NAV/current-ratio/capex/flags; `covenantResults` evaluates all seven; `checkLenderCovenants` posts waiver and persists breach markers | `lender.ts:652-679,266-324,689-804` | SV |
| Scheduler / Night caller | `covenantsNight` (after settlement sweeps) and `interestAccrualNight` (step-up) | `lending-night.ts:131-177,56-91` | SV |
| Persisted state + invariants | Breach markers are year-scoped (`covenant_breach_open:<year>:<name>`); capex funds key is reset to 0 on day 1 each year; markers/notice ids persist through ticks | `lender.ts:699-706`; `lending-night.ts:137-147`; `invariants.ts:826-833` | SV |
| Observation / alert | `get_lender_status` returns all seven `covenants` results with `observed`/`threshold`; waiver/default notices name `get_lender_status` | `finance.ts:900,981`; `observe-alerts.ts:1510-1534` | SV |
| Ledger / NAV settlement | Breach produces 25,000¢ × count fee and a persistent spread step-up that raises nightly interest | `lender.ts:338-356,717-753`; `lending-night.ts:66-74` | SV |
| Consent gap | `lender_consent:new_debt` is read at `finance.ts:167` and has no writer anywhere in `src/` | `finance.ts:167`; grep of all source | SV |
| Working-capital proxy | `workingCapitalCents: state.finance.cashCents` (documented proxy), not cash + receivables − current liabilities | `lender.ts:658-661` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Seven covenants enumerated and evaluated | SV | `lender.ts:54-63,266-324` |
| Six documents required for completeness | SV | `lender.ts:41-49,86-94` |
| Four thresholds computed from state | Partial | `lender.ts:68-74,652-679` (WC is cash-only) |
| Covenant check live at day 306 | SV | `lender.ts:689-697`; `lending-night.ts:148` |
| `no_new_debt` avoidable with consent | **Fails** | No writer for `lender_consent:new_debt` (FL-08) |
| `capex_cap` has a real writer | SV | `credit.ts:748-765`; `machinery.ts:485` |
| Missing document changes terms | **Fails for live terms** | `lenderPackageStatus` affects only `get_lender_status` (FL-03) |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Night check runs |
| Effective | Partial | Real breach consequences, but consent gap, WC proxy and read-only completeness (FL-03, FL-08, FL-12) |
| Observable/recoverable | Partial | Full results shown; no consent tool to recover from `no_new_debt` |
| Settled/durable | Pass | Markers/postings survive |
| Repeatable/economical | Partial | Unavoidable breach makes repeat borrowing costly |

Related findings: **FL-02**, **FL-03**, **FL-08**, **FL-10**, **FL-12**.
