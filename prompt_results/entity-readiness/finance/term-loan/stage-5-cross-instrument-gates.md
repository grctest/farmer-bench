# Stage 5 — Cross-instrument gates

## Scope

Verify `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, covenant checks
(`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢), and
insurance-maintained requirements gate the instrument at every relevant sale or payment
outlet.

## Covenant set

`src/farmbench/engine/lender.ts#LENDER_COVENANTS` = seven names; thresholds in
`COVENANT_THRESHOLDS`:

| Covenant | Threshold | Evaluated by |
|---|---|---|
| `min_working_capital` | 500,000¢ | `covenantResults` |
| `max_debt_to_nav` | 0.6 | `covenantResults` |
| `min_current_ratio` | 1.2 | `covenantResults` |
| `capex_cap` | 200,000¢ | `covenantResults` |
| `no_new_debt` | marker | `covenantResults` |
| `insurance_maintained` | active farm-level crop policy | `covenantResults` |
| `no_collateral_sale_without_consent` | marker | `covenantResults` |

`covenantInputsFromState` **does** include term-loan debt:
`totalDebtCents = finance.debtCents + sum(termLoans) + accrued_interest`. That is the
important state-derivation detail — the inputs are correct.

`checkLenderCovenants` is called from `covenantsNight` only when `hasLenderExposure`
(`src/farmbench/engine/finance/lending-night.ts` lines 227-232) is true; that predicate is
`finance.debtCents > 0 || applications.some(startsWith(LENDER_FILED_DOC_PREFIX))`.
`finance.debtCents` is pinned by `assertStateInvariants` to the operating-line ledger
(`operating_loan + accrued_interest`) and is **not** increased by `issueTermLoan`. So a
farm holding only a term loan (no operating line, no filed package) fails the gate and
skips the Day-306 check entirely — including `insurance_maintained`.

When the check does run: a breach prices a waiver fee (`covenantRemedy`), posts
`COVENANT_WAIVER` and a `LENDER_CURE_BY_PREFIX` day (`306 + 7 = 313`); passing the cure
day posts `COVENANT_DEFAULT` and `recordLoanDefaultConsequences` (rating down + lender
reputation).

## Lien / collateral gates

`lienSaleGuard(applications, collateralId)` and `lienSaleStatusForLot(state, lotId)` share
`lienSaleDecision`, returning `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE'}`
with `enablingTool: 'pay_off_lien'` (then `release_lien` after a payoff). The gate is
called from spot, elevator, markets, machinery, structures, leases, manure, specialty,
logistics, value-added-processing, market-system and postharvest sale paths.

It only bites when a collateral id was actually pledged. `request_credit` accepts
`collateralId` as an **optional** argument; there is no engine-side requirement, and
`CALIBRATED_LENDERS.commercialOperating.blanketLien` and
`equipmentTerm.purchaseMoneySecurityInterest` are declared but never read. So most term
loans carry no lien at all and the gate is vacuous for them (`TL-09`).

## Insurance-maintained gate

`covenantInputsFromState` uses `cropPolicyActiveFor(state, undefined)` — a farm-level
test that requires at least one active crop policy. When it runs, a missing policy breaches
`insurance_maintained`. Per-crop policy gates for named crop sales are separate and apply
at sale outlets regardless. The binding problem is that the whole covenant check is
skipped for term-only farms (`TL-08`).

## Complete trace

| Element | Detail |
|---|---|
| Public tools | no direct covenant tool; `get_lender_status` (read), `release_lien`/`pay_off_lien`/`record_collateral_pledge` (actions) |
| Registration / availability | `financeToolEntries` / `financeCreditToolEntries`; phases `*` for reads, `M/A/E` for actions; no predicates |
| Engine mutation | `checkLenderCovenants` → `postLedgerEntry` (waiver fee), `withCovenantMarker`, `recordLoanDefaultConsequences`; `lienSaleGuard` returns a decision only |
| Scheduler / Night | `covenantsNight` (conditional on `hasLenderExposure`) |
| Persisted state | `programsState.applications` (breach/waiver/cure/default markers), `funds.lender_spread_step_up_pts`, `finance.defaultedLoanId` |
| Observation / alert | `lender:covenant` named deadline; `COVENANT_BREACH`/`COVENANT_WAIVER`/`COVENANT_DEFAULT` notices with `get_lender_status`; `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` |
| Ledger / NAV | waiver fee debit `professional_fees` / credit `cash`; no posting on a clean check |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | lien and lender tools registered once; schemas admit actions |
| Reachable | partial | lien gate reachable only if a pledge exists (`TL-09`); covenant check unreachable for term-only farms (`TL-08`) |
| Executed | partial | `checkLenderCovenants` is real but skipped by the exposure predicate |
| Effective | partial | thresholds and insurance test correct when run; coverage is conditional |
| Observable | pass | breach/waiver/cure notices and `get_lender_status.covenants` disclose state |
| Settled / durable | pass | marker persistence and fee postings are idempotent per year |
| Repeatable | partial | second-year check unaware of an unfiled term loan |

## Findings

- **TL-08 (High)** — `covenantsNight` skips the entire covenant set for a term-loan-only farm.
- **TL-09 (High)** — no collateral requirement; the lien gate never engages for an
  unpledged term loan.
- **TL-14 (Medium)** — defaulted loan refinance bypasses the quarantine (details in stage 8).

## What this stage cannot claim

No sale or covenant run was executed; the call-site enumeration is static.
