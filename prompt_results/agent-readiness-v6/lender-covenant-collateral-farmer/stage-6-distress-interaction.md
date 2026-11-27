# Stage 6 — Distress interaction

## Stage verdict

Partially functional. Emergency micro-credit, returned-payment/hold clearing and credit-denial recording post state and cash; the automated denial screen is advisory-only relative to approval (source-verified; runtime not re-probed).

## Scope

Verify `request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold` and `record_credit_denial`: caps, period interest, rating events, supplier holds, overdraft distress, denial provenance and government-credit unlock authority.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | All four tools in `financeToolEntries`/`financeCreditToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `product`, `amountCents`, `supplierId` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | finance / finance-credit invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `#applyRatingEvent`, `#commercialDenialOnRecord`, `#creditDecision`; `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason` (:452). | source-verified |
| Scheduler / Night caller | Due disbursement settlement in `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`. | source-verified |
| Persisted state / invariants | Denial markers, supplier holds, rating events, loan ids; `assertStateInvariants`. | source-verified |
| Observation | `OVERDRAFT_DISTRESS` enabling tool at `observe-alerts.ts:1427`. | source-verified |
| Ledger / NAV / scoring | Interest/fees and disbursements via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

The agent records a genuine commercial denial, which unlocks government-direct credit; clearing a supplier hold restores supplier credit.

## Negative / guard path

A caller-created denial marker with no screen evidence is a trust-boundary risk; the `commercialDenialReason` screen is computed at `finance-credit.ts:175` and reported but approval gates on `commercialDenialOnRecord` at `credit.ts:226,545`.

## Citations

`src/farmbench/engine/credit.ts#applyOverdraftDistress`, `#applyRatingEvent`, `#commercialDenialOnRecord`, `#creditDecision`; `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason`; `src/farmbench/tools/registry/finance-credit.ts:163-188`; `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`.

## Stage findings

- **LC-10 — Medium — still-open:** the denial screen is reported but does not gate approval; see findings-and-fixes.md.
