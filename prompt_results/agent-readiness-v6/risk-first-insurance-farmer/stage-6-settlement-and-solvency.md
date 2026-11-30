# Stage 6 — Settlement and solvency

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

Premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority, debt discharge; cash/receivable/NAV once and bankruptcy gates stop mutation safely.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Finance/disaster/FSA tools registered once. | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; `registry/disaster-aid.ts` | source-verified | Pass |
| Reachable | Bankruptcy gate checked in dispatcher before mutation. | `src/farmbench/runner/dispatcher.ts#invokeTool`; `engine/scoring.ts#bankruptcyReason` | source-verified | Pass |
| Executed | Night passes post premiums, rent, payroll, tax and indemnities. | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` / `#insuranceSettlementNight`; `obligations-night.ts#leaseRentNight` | source-verified | Pass |
| Effective | `liquidationPriority`/`debtDischarge` settle debts in order; terminal payout gated. | `src/farmbench/engine/fsa.ts#liquidationPriority` / `#debtDischarge`; `scoring.ts#terminalSettlementPayout` | source-verified | Pass |
| Observable / recoverable | Payable wall and FSA payment reads expose balances and dates. | `obligations-night.ts#upcomingObligationItems`; `finance.ts` | source-verified | Pass |
| Settled / durable | Balanced postings once; `assertStateInvariants` after tick/year boundary. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second policy/claim cycle structurally available; solvency not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** finance/FSA/disaster tools named in scope.
- **Registration / availability predicate:** bankruptcy guard in dispatcher.
- **Handler:** settlement handlers post balanced entries.
- **Engine mutation:** cash/receivables/debts persisted.
- **Scheduler / Night caller:** `createFinanceSystem` Night orchestration calls insurance/obligation/tax passes.
- **Persisted state / invariants:** postings balanced and invariant-checked.
- **Observation / alert:** payable wall with due days.
- **Ledger / NAV / settlement:** `scoreFarmRun`/`terminalSettlementPayout` include liabilities.

## Positive path

Keep payables current, settle indemnity and grant receivable, assert solvency and single postings.

## Negative / guard path

Let payables lapse into bankruptcy; assert further mutation is gated safely with typed reason.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
