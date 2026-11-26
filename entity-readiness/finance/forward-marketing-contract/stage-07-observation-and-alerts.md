# Stage 7 — Observation and alerts (forward contract) — FAIL

Verdict: **fail** — contract deadlines are published, but `get_contract_settlement` advertises `settle_forward_contract`, which is not registered anywhere in `src`. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `namedDeadlines` publishes delivery/payment dates | source-verified | `observe-alerts.ts:399-421` | pass |
| `get_contract_terms` names registered enabling tools | source-verified | `quotes.ts:616,632` (`roll_forward_contract`, `cancel_forward_contract`) | pass |
| `get_contract_settlement` names `settle_forward_contract` | source-verified | `quotes.ts:668` | **fail (F-14)** |
| `settle_forward_contract` registered | source-verified | grep: only the literal above; 0 `name:` entries | **fail (F-14)** |
| Alert enabling tools validated against registry | source-verified | `enabling-tool-integrity.ts#validateRegisteredToolReference:118` (observation only) | pass |

## Full trace

- **Public tool/action + schema:** `get_contract_settlement`, `get_contract_terms`, `get_observation`.
- **Registration/availability:** read tools phase `*`; settlement is automatic, not a tool.
- **Handler:** `quotes.ts#getContractSettlementTool:645-670` returns `enablingTool: 'settle_forward_contract'` per row.
- **Engine mutation:** none on the read path.
- **Scheduler/Night:** `settleDueForwardContracts` posts automatically; no tool required.
- **Persisted state/invariants:** validation applies to observation alerts, not arbitrary tool-result strings.
- **Observation/alert:** the agent is directed to a nonexistent tool — a recoverability failure.
- **Ledger/NAV:** no direct effect, but an agent may stall waiting for a tool that never runs.
- **Fix refs:** F-14.
