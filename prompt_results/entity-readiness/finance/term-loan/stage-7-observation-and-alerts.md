# Stage 7 — Observation and alerts

## Scope

Verify `get_credit_status` and `buildObservation` disclose the position, its terms, next
payment or deadline, collateral status and the next enabling tool; a hidden covenant
breach or margin call is agent friction.

## Tool readouts

`get_credit_status` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`):

| Field | Source |
|---|---|
| `termLoans[]` | `state.finance.termLoans` — id, balance, annual bps, due year/day |
| `defaultedLoanId` | `state.finance.defaultedLoanId` |
| `lenderStandingScore` / `lenderStandingFactor` | `getReputationScore`, `lenderStandingTermFactor` |
| `availabilityReason`, `creditDecision` block | `creditProductAvailable`, `creditDecision` — **for the hard-coded `equipment_term`/`government_direct` product** unless `whatIf` |
| `nextDue` | `upcomingObligationItems(state, 30).items[0]` |
| `enablingTool` | hard-coded `'request_credit'` |
| `ignoredArgs` | caller rate/document overrides |

`get_lender_status` publishes `covenants`, `covenantInputs`, `borrowingBaseCents`,
`pledgedCollateral`, `termLoans`, `defaultedLoanId`, `nextCovenantCheckDay`,
`enforcementActive`. `get_finance` returns the raw `finance` record including
`termLoans`. `get_upcoming_obligations` lists each loan as a `term_loan` row with the
balance due and scheduled day; `project_cash_flow` projects the shortfall.

## Observation (`buildObservation`) and alerts

- `Observation.finance` = `{cashCents, debtCents, operatingLineCents, navCents,
  emergencyLoan?}`. `debtCents` is the **operating-line** balance only (the invariant
  pins it to `operating_loan + accrued_interest`), so term-loan debt is absent from this
  slice. `navCents` does include term debt via `computeNav`.
- `Observation.cashFlow` is built from `upcomingObligationItems(state, 14)`; a term loan
  due within 14 days contributes to `payableCents` and can trigger the critical
  `cash_flow:payable_wall` alert with `project_cash_flow`.
- `Observation.lender` is produced by `lenderObservation` in
  `src/farmbench/engine/observe.ts` and returns **undefined** unless there is at least
  one pledged collateral id, an open covenant breach, or `finance.defaultedLoanId`. A
  plain term-loan farm has none of those, so no lender block, no due-day countdown and
  no `get_lender_status` enabling tool appear in the observation.
- `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts`) emits
  `lender:covenant` (day 306, `get_lender_status`) and `lender:line` (day 275), but no
  per-loan maturity deadline and no `term_loan` deadline kind.
- Notice-to-tool map routes `COVENANT_BREACH`/`COVENANT_WAIVER`/`COVENANT_DEFAULT` →
  `get_lender_status` and `SALE_REQUIRES_LIEN_RELEASE` → `release_lien`.

## Findings

- **TL-12 (Medium)** — `buildObservation` hides term loans: the `lender` block is
  conditional and the `finance` slice excludes term debt; only a loan maturing inside 14
  days surfaces (as an anonymous total in `cashFlow`). The agent must call
  `get_credit_status`/`get_lender_status`/`get_finance` to know it has a loan.
- **TL-18 (Low)** — `get_credit_status`'s `availability`, `decision` and `rateBps` are
  computed for `authoritativeProduct` (`equipment_term`, or `government_direct` when a
  denial is on record) and `authoritativeRating`, not for the caller's requested
  `product`/`rating`, unless `whatIf: true`. The `whatIf` hypothetical block is honest,
  but a plain status read can report an `equipment_term` availability while the agent is
  preparing a `storage_facility` request.

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `get_credit_status`, `get_lender_status`, `get_finance`, `get_upcoming_obligations`, `project_cash_flow` |
| Registration / availability | phases `*`; no predicates |
| Handler | `financeToolEntries` inline reads; `get_finance` returns `state.finance` |
| Engine reads | `creditDecision`, `creditProductAvailable`, `lenderStandingTermFactor`, `upcomingObligationItems`, `computeNav` |
| Night | none (reads) |
| Persisted state | read-only |
| Observation | `finance` (no term debt), `cashFlow`, conditional `lender`, `namedDeadlines` |
| Ledger / NAV | `navCents` via `computeNav`; no postings |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | all read tools registered once, phase `*` |
| Reachable | pass | no state predicate |
| Executed | pass (source) | real handlers |
| Effective | partial | status tools disclose term loans; observation does not (`TL-12`), status product scoping is misleading (`TL-18`) |
| Observable | partial | deadline/covenant alerts exist, per-loan deadline absent from `namedDeadlines` |
| Settled / durable | pass | read-only, recomputed |
| Repeatable | pass | pure reads |

## What this stage cannot claim

No observation object was built at runtime for a term-loan farm; the conditionality above
is from source.
