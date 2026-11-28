# Stage 6 — Distress interaction

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial`; caps, period interest, rating events, supplier holds, overdraft distress, denial provenance, government-credit unlock.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | distress tools registered once. | source-verified |
| Reachable | caps/eligibility gates. | source-verified |
| Executed | distress/rating mutations run. | source-verified |
| Effective | holds/denial unlock government credit. | source-verified |
| Observable/recoverable | specific codes and enabling tools. | source-verified |
| Settled/durable | loan ids; interest accrual once. | source-verified |
| Repeatable/economical | repeated denial deduped. | source-verified |

## Complete trace
- **Tool/action and schema:** `request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial`.
- **Handler:** `tools/registry/finance-credit.ts` entries.
- **Engine mutation:** `credit.ts#applyOverdraftDistress` / `#applyRatingEvent` / `#commercialDenialOnRecord`.
- **Scheduler/Night caller:** `lending-night.ts#interestAccrualNight`.
- **Persisted state/invariants:** unique loan ids; `assertStateInvariants`.
- **Observation/alert:** distress notices.
- **Ledger/NAV:** fee/interest posted once.
- Exact symbols: src/farmbench/engine/credit.ts#applyOverdraftDistress / #applyRatingEvent / #commercialDenialOnRecord; src/farmbench/engine/finance.ts#settleDueCreditDisbursements.

## Positive path
Record a returned payment and clear the supplier hold; assert rating event and reinstatement fee once.

## Negative / guard path
Duplicate returned payment; assert no double fee or rating event.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
