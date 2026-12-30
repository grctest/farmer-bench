# Stage 1 — Identity and terms

## Scope

`operating line` (Operating line, a revolving short-term credit line): verify its terms are
catalog-/state-derived (`DEFAULT_PRIME_PCT = 8.0`, `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000`)
and exposed by `get_credit_status` with state-derived values; a caller-supplied rate, price,
premium or deadline is a finding.

Parameters: seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days.
Evidence class: `source-verified` only (no dispatcher probe).

## Identity in the product surface

- The product id is `operating_line` in `CREDIT_PRODUCTS`
  (`src/farmbench/engine/credit.ts#CREDIT_PRODUCTS`).
- Published terms are code constants, not a mutable catalog row (documented in
  `lat.md/catalog-domains.md`: "loan terms are code-driven"):
  - `DEFAULT_PRIME_PCT = 8.0` — `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT`
  - rating spreads `A 2.5`, `B 4.0`, `C 6.0` — `RATING_SPREAD_PCT` /
    `creditRateSpreadPct`
  - `CREDIT_PRODUCT_TERM_DAYS.operating_line = 275`
  - `BASE_LAG_DAYS.operating_line = 1`
  - `CREDIT_PRODUCT_CAPS_CENTS.operating_line = COMMERCIAL_CREDIT_MAX_CENTS` (100,000,000¢)
  - `OPERATING_LINE_DUE_DAY = 275`, review window days `1`–`30` then `275+`,
    `COVENANT_CHECK_DAY = 306`, `CURE_WINDOW_DAYS = 7`, `GUARANTEE_FEE_BPS = 150`
    (`src/farmbench/engine/lender.ts`)
  - `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` is the sibling micro-loan cap, exposed by
    `emergencyMicroCreditObservation`; it is not an operating-line term.
- Facility size is opening state, not a term lookup:
  `OPERATING_LINE_CENTS = 5_000_000` in `src/farmbench/engine/scenario.ts` (written to
  `finance.operatingLineCents`).

## State-derived exposure (`get_credit_status`)

`get_credit_status` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`,
phase `*`) reads live state and publishes:

- `primePct: DEFAULT_PRIME_PCT` (constant), `lineRateBps: operatingLineRateBps(state, clock)`
  (state-derived), `lenderStandingScore`, `lenderStandingFactor`
- `operatingLineCents`, `outstandingDebtCents`, `availableLineCents`,
  `operatingLine: { tierCapCents, persistedLineLimitCents, rolloverDay }`
- `termLoans`, `defaultedLoanId`, `borrowingBaseCents`, `availabilityReason`,
  `ignoredArgs`

Caller overrides (`rating`, `product`, `amountCents`, filing booleans, etc.) are honoured
only under `whatIf: true`; otherwise they are echoed in `ignoredArgs` (resolved prior
finding `OL-01`). `CREDIT_RATE_TENOR_ARG_KEYS` (including `rateBps`, `primePct`,
`tenorDays`, `lagDays`) is always echoed when supplied.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | one registry entry, domain `finance`, action `get_credit`, phase `*`, no placeholder (`TOOL_REGISTRY`) |
| Reachable | pass | available in every phase from the standard opening; no state predicate |
| Executed | pass (source) | handler reads persisted finance/ledger/reputation; no caller economics outside `whatIf` |
| Effective | partial | `lineRateBps` is state-derived but clamped to a constant (`OL-11`) |
| Observable | partial | terms published, but the operating line is not evaluated as a product (`OL-13`, `OL-19`) |
| Settled / durable | pass | read-only; no ledger post |
| Repeatable | pass | pure read, recomputed each call |

## Complete trace

| Element | Detail |
|---|---|
| Public tool | `get_credit_status`; schema via `schemaWithExtraArgs('get_credit_status','finance',{amount})`; handler also reads `whatIf`, `rating`, `product`, `amountCents`, filing booleans |
| Registration / availability | `financeToolEntries`, phase `*`, no `available` predicate; `availableToolsForState` admits in all phases |
| Handler | inline `invoke` in `src/farmbench/tools/registry/finance.ts#financeToolEntries` (order 27) |
| Engine reads | `creditRatingFromApplications`, `operatingLineRateBps`, `lenderStandingTermFactor`, `lenderLineLimitCents`, `creditProductAvailable`, `creditDecision`, `creditRateBps`, `computeNav` |
| Night caller | none (read-only) |
| Persisted state | reads `finance.*`, `programsState.applications/funds`, `reputation.counterparties.lender`, `ledger` |
| Observation / alert | tool result; observation deadlines carry `lender:line` and `lender:covenant` |
| Ledger / NAV | none; `outstandingDebtCents` mirrors `finance.debtCents` |
| Evidence class | `source-verified` |

## Findings

- **OL-11 (High)** — `operatingLineRateBps` can never leave the band ceiling; see stage 3.
- **OL-13 (Medium)** — the tool's `availabilityReason`, `decision.product` and `enablingTool`
  evaluate `equipment_term`/`government_direct`, not `operating_line`.
- **OL-19 (Low)** — `rateBps` is the equipment/government product rate while `lineRateBps`
  is the line rate; the two can differ (e.g. 1200 vs 875 bps).

## What this stage cannot claim

No runtime probe was executed, so it is not claimed that `get_credit_status` returns
specific values through the live dispatcher; the claims above are read from current source.
