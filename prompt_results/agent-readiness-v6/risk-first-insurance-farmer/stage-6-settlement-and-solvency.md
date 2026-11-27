# Stage 6 — Settlement and solvency

Stage verdict: **Fully functional by source**.

## Scope

Premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority, debt discharge, bankruptcy guards.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority, debt discharge, bankruptcy guards. | source-verified |
| Reachable | `get_fsa_payment` (finance.ts:1200); settlement is otherwise Night-driven, not a single tool. | source-verified |
| Executed | Night systems are fixed; `invokeTool` checks bankruptcy before dispatch (dispatcher.ts:1143). | source-verified |
| Effective | `liquidationPriority`/`debtDischarge` sort and settle assets; `terminalSettlementPayout` handles insolvency recovery. | source-verified |
| Observable/recoverable | Payable wall and payment status are observable. | source-verified |
| Settled/durable | Cash, receivables and NAV post once; bankruptcy is derived from state, not caller outcome. | source-verified |
| Repeatable/economical | Drive a solvent season with all payables paid; assert one cash posting per obligation and positive terminal NAV. / Force insolvency; assert bankruptcy gate blocks further mutation and terminal payout follows liquidation priority. | source-verified |

## Complete trace

- **Public tool / action and schema:** Premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority, debt discharge, bankruptcy guards.
- **Registration and availability predicate:** `get_fsa_payment` (finance.ts:1200); settlement is otherwise Night-driven, not a single tool.
- **Handler:** Night systems are fixed; `invokeTool` checks bankruptcy before dispatch (dispatcher.ts:1143).
- **Engine mutation:** `liquidationPriority`/`debtDischarge` sort and settle assets; `terminalSettlementPayout` handles insolvency recovery.
- **Scheduler / Night caller:** `createFinanceSystem` wires billing/settlement/rent; terminal guards stop further mutation after bankruptcy.
- **Persisted state and invariants:** Cash/receivable/ledger reconcile once; `assertStateInvariants` holds across the year boundary.
- **Observation / alert:** Payable wall and payment status are observable.
- **Ledger / NAV / settlement:** Cash, receivables and NAV post once; bankruptcy is derived from state, not caller outcome.

Exact source symbols: src/farmbench/engine/fsa.ts#liquidationPriority; src/farmbench/engine/fsa.ts#debtDischarge; src/farmbench/engine/scoring.ts#terminalSettlementPayout; src/farmbench/engine/scoring.ts#bankruptcyReason; src/farmbench/runner/dispatcher.ts#invokeTool.

## Positive path

Drive a solvent season with all payables paid; assert one cash posting per obligation and positive terminal NAV.

## Negative / guard path

Force insolvency; assert bankruptcy gate blocks further mutation and terminal payout follows liquidation priority.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
