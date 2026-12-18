# Stage 1 — Identity and terms

Persona: seed `1` · ruleset `realism_v1` · standard opening (40 leased acres, 10,000,000¢ cash, 5,000,000¢ operating line, zero debt) · 365-day horizon.
Runtime: **not re-probed** (no operator authorization). Every claim below is source-verified unless labelled otherwise.

## What the instrument is

The `operating line` is one entry of the closed credit-product list `CREDIT_PRODUCTS` in `src/farmbench/engine/credit.ts` (`:23-33`), typed as `CreditProduct` and narrowed by `isCreditProduct` (`:39-41`). It is a **revolving facility on the farm finance state**, not a discrete position: principal lives in `finance.debtCents` and the `operating_loan` ledger account, accrued interest in `accrued_interest`, and the facility ceiling in `finance.operatingLineCents`. It is seeded by the opening scenario (`src/farmbench/engine/scenario.ts`, `OPERATING_LINE_CENTS = 5_000_000` at `:83`, stamped at `:774`), not opened by a tool.

## Trace

| Element | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Product identity | `'operating_line'`, term days 275, draw cap `COMMERCIAL_CREDIT_MAX_CENTS` (100,000,000¢) | `credit.ts#CREDIT_PRODUCTS`, `#CREDIT_PRODUCT_TERM_DAYS`, `#CREDIT_PRODUCT_CAPS_CENTS` | source-verified |
| Prime authority | `DEFAULT_PRIME_PCT = 8.0`, a source constant ("provisional default prime rate when the caller states none") | `credit.ts#DEFAULT_PRIME_PCT` (`:909`) | source-verified |
| Rating spread | `RATING_SPREAD_PCT = {A: 2.5, B: 4.0, C: 6.0}`; `creditRatePct(product, rating, prime)` = prime + spread for non-government products | `credit.ts#RATING_SPREAD_PCT` (`:81-85`), `#creditRatePct` (`:357-375`), `#creditRateBps` (`:893-899`) | source-verified |
| Emergency micro cap | `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000`, flat `EMERGENCY_MICRO_PERIOD_PCT = 0.08` per `EMERGENCY_MICRO_PERIOD_DAYS = 10`, annual equivalent ≈ 292% | `credit.ts` (`:88`, `:126-146`), `#emergencyMicroLoanInterestCents` (`:487-498`) | source-verified |
| Standing term factor | `lenderStandingTermFactor(state) = round((2 − reputationTermsMultiplier(lenderScore)) × 1000)/1000`, range 0.9–1.1, neutral 1.0 at score 50 | `credit.ts#lenderStandingTermFactor` (`:902-905`), `reputation.ts#reputationTermsMultiplier` (`:109-111`) | source-verified |
| Terms readout | `get_credit_status` publishes `primePct: DEFAULT_PRIME_PCT`, `rateBps: creditRateBps(authoritativeProduct, …)`, `operatingLine {tierCapCents, persistedLineLimitCents, rolloverDay: 275}`, `lenderStandingScore`, `lenderStandingFactor` | `tools/registry/finance.ts#financeToolEntries` (`:1424-1474`) | source-verified |
| Lender readout | `get_lender_status` publishes `recorded.rateBps = creditRateBps('operating_line', rating, DEFAULT_PRIME_PCT)`, `persistedSpreadPts`, `lineLimit`, `rollover`, `standingBand` | `tools/registry/finance.ts#financeToolEntries` (`:1660-1769`) | source-verified |
| Calibrated commercial terms | `CALIBRATED_LENDERS.commercialOperating = {minRatePct 7.75, maxRatePct 8.75, primeSpreadPct 1, termYears 1, blanketLien true}` — **no caller anywhere in `src/`** | `calibrated-finance.ts` (`:509-516`) | source-verified |

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| The line's identity exists exactly once in the registry | `TOOL_REGISTRY` rejects duplicate names (`tools/registry.ts` `:908-917`); `borrow_operating_line`, `repay_operating_line`, `get_credit_status`, `get_lender_status` each occur once in `src/` | source-verified |
| Prime and the emergency cap are fixed source constants, not caller inputs | `DEFAULT_PRIME_PCT` is a literal; `request_credit`/`get_credit_status`/`get_lender_status` echo `rateBps`/`primePct` arguments in `ignoredArgs` | source-verified |
| The line rate is state-derived | `interestAccrualNight` reads persisted rating marker, `lender_spread_step_up_pts`, package spread and lender reputation each Night | source-verified |
| The published line rate equals the charged rate | **No** — see OLC-03 (`findings-and-fixes.md`) | source-verified |
| The calibrated commercial operating band is honoured | **No caller** of `CALIBRATED_LENDERS.commercialOperating`; charged spread is `RATING_SPREAD_PCT` | source-verified |

## Gate assessment

- **Exposed** — yes: one registry entry each, phase `M/A/E` for mutations and `*` for readouts, provider-visible.
- **Reachable** — yes: the facility exists from day 1 with a 5,000,000¢ tier cap.
- **Executed** — yes: draw/accrue/repay all route to real handlers and engine functions.
- **Effective** — partially: interest is real, but terms are split across `DEFAULT_PRIME_PCT` + provisional `RATING_SPREAD_PCT` while the calibrated commercial operating table is dead (OLC-07).
- **Observable** — partially: prime, standing factor and persisted spreads are published, but no readout publishes the effective line rate (OLC-03).
- **Settled** — yes: every movement is a balanced ledger posting; NAV counts `debtCents` as a liability (`scoring.ts` `:829-834`).

## Stage verdict

**Partially functional.** Identity, caps and constants are source-verified and single-sourced; the effective-rate authority is fragmented and not fully disclosed.
