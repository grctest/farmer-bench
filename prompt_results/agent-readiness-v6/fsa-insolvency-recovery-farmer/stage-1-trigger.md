# Stage 1 — Trigger

Bankruptcy is reached through documented cash/payable conditions via the single `bankruptcyReason` authority; a caller cannot declare insolvency. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_upcoming_obligations`, `project_cash_flow`, `get_fsa_payment` publish the payable wall |
| Reachable | Pass | loan default, payment failure, 3 negative-NAV days or 5 negative-cash days |
| Executed | Pass | `bankruptcyReason` (scoring.ts:1422) returns a specific reason |
| Effective | Pass | `isBankrupt` gates dispatcher tools and scoring |
| Observable | Pass | finance alerts, obligation horizon, cash-flow projection |
| Settled/durable | Pass | finance flags persisted on state |
| Repeatable | Pass | deterministic conditions, no caller claim |

## Complete trace

- **Public tool / schema:** `get_fsa_payment` (registry/finance.ts:1244) is the FSA readout; `get_upcoming_obligations`/`project_cash_flow` disclose the payable wall.
- **Registration / predicate:** `financeToolEntries` in `TOOL_REGISTRY`; `invokeTool`.
- **Handler:** `registry/finance.ts:1259` calls `fsaPaymentReadout` (advisory); no tool sets insolvency.
- **Engine mutation:** `bankruptcyReason:1422-1440` reads `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays >= 3`, or cash < -200000 with debt at operating line for 5 days; `isBankrupt:766`.
- **Scheduler / Night:** `finance/obligations-night.ts` and lifecycle passes update the flags.
- **Persisted state / invariants:** `state.finance` flags; `assertStateInvariants` balances.
- **Observation / alert:** high-severity `finance` alert when payables exceed cash; `get_fsa_payment` readout.
- **Ledger / NAV:** none at trigger; terminal settlement posts later.
- **Source symbols:** `scoring.ts#bankruptcyReason:1422`, `#isBankrupt:766`; `fsa.ts#isInsolvent`; `registry/finance.ts:1244`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`, `get_insolvency_status`, `terminalSettlementPosting`. Historical stage analysis above is retained.
