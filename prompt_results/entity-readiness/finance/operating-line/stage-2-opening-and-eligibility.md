# Stage 2 — Opening and eligibility (operating line)

Verdict: **Fully functional** (source-verified). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Reachable | `borrow_operating_line` has no availability predicate beyond phase `M/A/E`; cash, line and collateral are checked inside the handler | Pass |
| Capacity | Handler compares `debtCents + amount` against `lenderLineLimitCents(...) + collateralHeadroom` and against `operatingLineCents + collateralHeadroom` | Pass |
| Cash posts once | `src/farmbench/engine/finance.ts#borrowOperatingLine` posts one balanced effect: debit `cash`, credit `operating_loan`, then sets `finance.debtCents` from the pre-call value | Pass |
| Unique position | A single aggregate line (`finance.operatingLineCents` / `debtCents`), not an id-bearing position; draws are ledger-sequence-id'd by `POST-` entries | Pass (aggregate by design) |
| Rejected opening posts nothing | Both `LOAN_LIMIT_EXCEEDED` branches return the original `state`; the `INVALID_AMOUNT` catch also returns the original `state` | Pass |
| Consent gate | `consent:true` is granted only when the year-stamped package is complete, no covenant is open, rating is not `D`, and `collateral_sold_without_consent` is absent | Pass |

## Trace

- Tool: `borrow_operating_line` → handler in `src/farmbench/tools/registry/finance.ts#financeToolEntries`.
- Engine: `src/farmbench/engine/finance.ts#borrowOperatingLine`; headroom from `pledgedCollateralHeadroomCents(deriveCollateralFunds(state))` and `lenderLineLimitCents`.
- Ledger: `src/farmbench/engine/ledger.ts#postLedgerEntry` via `applyEffects`.
- Rejection codes: `LOAN_LIMIT_EXCEEDED` (with `enablingTool: get_lender_status`), `VALIDATION_ERROR`, `INVALID_AMOUNT`.

## Findings

None at this stage. Opening is gated, posts once and fails non-destructively. The aggregate-line design means "unique id and dates" from the generic checklist maps to the ledger posting sequence, not an entity id.
