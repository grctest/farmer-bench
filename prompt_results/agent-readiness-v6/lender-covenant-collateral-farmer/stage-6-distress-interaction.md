# Stage 6 — Distress interaction (lender-covenant farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial`: caps, period interest, rating events, supplier holds, overdraft distress, denial provenance, government-credit unlock authority.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Distress actions registered in finance/finance-credit entries. | source-verified |
| Reachable | Caps and prerequisites enforced in handlers. | source-verified |
| Executed | `credit.ts#applyOverdraftDistress:529`, `#applyRatingEvent:428`, `#commercialDenialOnRecord:689`; denial recorded as provenance only. | source-verified |
| Effective | Adverse underwriting unlocks government-direct authority; caller-created denial cannot. | source-verified |
| Observable/recoverable | `get_credit_status:938` discloses rating/holds and enabling tools. | source-verified |
| Settled/durable | Rating/hold markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Distress charges post once per event; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `request_emergency_micro:382`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial` (provenance at `finance-credit.ts:640`).
- **Registration/availability:** `finance.ts#financeToolEntries:255`; `TOOL_REGISTRY:579`.
- **Handler:** finance distress handlers.
- **Engine mutation:** `credit.ts#applyOverdraftDistress:529`, `#applyRatingEvent:428`, `#commercialDenialOnRecord:689`; `finance.ts#settleDueCreditDisbursements:668`.
- **Scheduler/Night caller:** Night interest accrual `lending-night.ts:64`.
- **Persisted state/invariants:** rating events, supplier holds; `assertStateInvariants:115`.
- **Observation/alert:** `get_credit_status:938`; `buildObservation:2702`.
- **Ledger/NAV:** period interest/fees via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/tools/registry/finance.ts:382`; `src/farmbench/tools/registry/finance-credit.ts:640,669`; `src/farmbench/engine/credit.ts:428,529,677,689,713`; `src/farmbench/engine/finance.ts:668`.

## Positive path
Record a genuine adverse denial; assert government-direct underwriting unlocks with provenance intact.

## Negative / guard path
Record a caller-claimed denial; assert it is provenance only and cannot unlock underwriting.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
