# Stage 7 — Cost posting: wages and owner labour

Verdict: **Not functional** for the crew. Payroll posting, withholding reconciliation and owner-labour costing are live, but no flower cut books hours, so no wage or owner-labour bill posts once per cut.

## Seven gates

| Gate | Result | Basis |
|---|---|---|---|
| Exposed | Fail | No flower wage action |
| Reachable | Fail | No cut hours |
| Executed | Fail | No flower settlement trigger |
| Effective | Fail | No net-margin effect |
| Observable and recoverable | Fail | No cut cost readout |
| Settled and durable | Fail | No flower wage ledger entry |
| Repeatable and economical | Fail | No four-cut wage reconciliation |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Wage posting is live | `src/farmbench/engine/labor.ts#settleWorkerPay:169` | Posts wages for booked hours | source-verified |
| Owner labour is priced | `src/farmbench/engine/labor.ts#ownerLaborCostCents:414` | Published owner-hour cost | source-verified |
| Withholding is reconciled | `src/farmbench/engine/labor.ts#assertWithholdingReconciled:221` | Invariant for payroll state | source-verified |
| Payroll penalties are live | `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight:19` | Late payroll consequence | source-verified |
| Ledger is authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | Balanced posting | source-verified |
| Scoring reads margin | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | Whole-farm net margin | source-verified |
| Design intent requires one posting | `lat.md/finance.md:11`, `lat.md/machinery-labor.md:23` | Ledger and wage docs generic | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic payroll tools; no cut wage action.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** `settleWorkerPay:169` posts for known booked hours; no cut hours.
4. **Engine mutation.** No flower wage row.
5. **Scheduler / Night caller.** `payrollPenaltyNight:19` generic.
6. **Persisted state + invariants.** `assertWithholdingReconciled:221` holds trivially.
7. **Observation / alert.** No cut cost disclosure.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` books no flower wage.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-08 (Medium). Fix: stamp each cut period with the booked hours and post wages/owner labour exactly once through `settleWorkerPay:169`/`ownerLaborCostCents:414`, with overtime and withholding reconciled by `assertWithholdingReconciled:221` and visible in `scoreFarmRun:968`. See `findings-and-fixes.md`.
