# Stage 6 — Settlement and solvency

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `get_fsa_payment`, plus Night settlement and terminal guards.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Premium billing | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | source-verified | Premium posted at Night. |
| Indemnity settlement | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | source-verified | Posts once from persisted policy. |
| Liquidation order | `src/farmbench/engine/fsa.ts#liquidationPriority` | source-verified | Deterministic asset priority. |
| Debt discharge | `src/farmbench/engine/fsa.ts#debtDischarge` | source-verified | Discharge arithmetic bounded by recovery. |
| Bankruptcy gate | `src/farmbench/engine/scoring.ts#bankruptcyReason` | source-verified | Reason or null. |
| Terminal payout | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | source-verified | Terminal settlement. |
| Dispatch terminal guard | `src/farmbench/runner/dispatcher.ts#invokeTool` (line 1196) | source-verified | Stops mutation after bankruptcy. |

## Trace

- Premiums and indemnities post through `postLedgerEntry` once per key.
- Cash/receivable/NAV changes derive from the ledger balance, not from caller fields.
- Bankruptcy is checked in dispatcher before tool mutation, so further mutation
  stops safely.
- Insolvency recovery routes through `terminalSettlementPayout`/`liquidationPriority`,
  not asset-value guesswork.

## Verdict

**Fully functional (source-supported).** Settlement posts once and terminal guards
are in the dispatch path. Runtime not re-probed.
