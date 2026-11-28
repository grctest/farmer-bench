# Stage 6 — Settlement and solvency

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

Premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority and debt discharge; cash/receivable/NAV once and bankruptcy gates.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | finance/FSA tools registered once. | source-verified |
| Reachable | Payable wall and obligation state. | source-verified |
| Executed | `insuranceSettlementNight`, `insuranceBillingNight`, finance Night sweeps post entries. | source-verified |
| Effective | `liquidationPriority`/`debtDischarge` produce state-derived settlement. | source-verified |
| Observable/recoverable | `get_upcoming_obligations`/`get_fsa_payment` disclose payables. | source-verified |
| Settled/durable | Cash/receivable/NAV post once; `assertStateInvariants`. | source-verified |
| Repeatable/economical | Bankruptcy guards stop further mutation safely. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_fsa_payment`, finance payment tools, bankruptcy guards through `invokeTool`.
- **Registration and availability predicate:** Finance/FSA domains; insolvency state.
- **Handler:** `postLedgerEntry` in handlers and Night systems.
- **Engine mutation:** Cash and receivables updated once.
- **Scheduler / Night caller:** `insuranceSettlementNight`, `leaseRentNight`, `terminalSettlementPayout`.
- **Persisted state and invariants:** `assertStateInvariants` and `bankruptcyReason` guard.
- **Observation / alert:** Payable/readout notices with enabling tools.
- **Ledger / NAV / settlement:** Premiums/indemnities/rent/payroll/tax post once; NAV includes receivables/liabilities.

Exact source symbols: src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight; src/farmbench/engine/fsa.ts#liquidationPriority / #debtDischarge; src/farmbench/engine/scoring.ts#bankruptcyReason / #terminalSettlementPayout; src/farmbench/runner/dispatcher.ts#invokeTool.

## Positive path

Settle indemnities and payables through the Night wall; assert one cash posting and NAV reconciliation.

## Negative / guard path

Trigger insolvency; assert bankruptcy gates stop mutation with unchanged ledger.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
