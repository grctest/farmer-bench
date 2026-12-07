# Stage 6 - Distress interaction

`request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`,
`record_credit_denial` and their caps, rating events and provenance.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `request_emergency_micro` (`src/farmbench/tools/registry/finance.ts:471`), `record_returned_payment` (`finance-credit.ts:1070`), `clear_supplier_hold` (`:1152`), `record_credit_denial` (`:704`). |
| Reachable | pass | Distress conditions (negative cash, holds) enable them. |
| Executed | pass | Handlers mutate rating, holds and loans. |
| Effective | pass | Overdraft distress and rating events are engine authorities (`src/farmbench/engine/credit.ts#applyOverdraftDistress`, `:579`; `#applyRatingEvent`, `:478`). |
| Observable/recoverable | pass | Rejections name the enabling tool (`finance-credit.ts:738`, `:1179`). |
| Settled/durable | pass | Markers and loans persist; disbursements settle once (`finance.ts:733`). |
| Repeatable/economical | pass | Caps and periods bound repeats. |

## Trace

- Public tool/action and schema: the four tools above.
- Registration/availability: provider-visible.
- Handler: finance and finance-credit registries.
- Engine mutation: rating band, supplier hold, emergency loan, denial provenance.
- Scheduler/Night caller: `src/farmbench/engine/finance/lending-night.ts`; `applyOverdraftDistress` (`:180`).
- Persisted state/invariants: denial record, hold markers, loan ids.
- Observation/alert: credit status.
- Ledger/NAV: cash/debt postings.
- Source symbol: `src/farmbench/engine/credit.ts#commercialDenialOnRecord` (`:786`), `#emergencyMicroDistressReason`; `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` (`:733`).
- Evidence class: source-first; runtime not re-probed.

## Notes

`record_credit_denial` records a caller-claimed off-sim denial as provenance
only (`finance-credit.ts:708-709`), while the authoritative commercial denial
comes from an adverse `request_credit` outcome (`commercialDenialOnRecord`).
That separation is the correct trust boundary.
