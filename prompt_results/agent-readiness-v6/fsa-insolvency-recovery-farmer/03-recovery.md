# Stage 3 - Recovery

`insolvencyRecovery` walks the liquidation order once and computes a single recovery and discharge that feeds `terminalSettlementPayout`. The only agent-facing reach is the read-only status tool; the posting is harness-side.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Recovery computation | `get_insolvency_status` (advisory) | Order 36.5 | Read handler | For each asset type in priority order: `debtDischarge(remaining, recovered)`; `remaining` never negative and each asset bucket used once | - | Pure; no mutation | Status publishes recovery/discharge/remaining | - | `src/farmbench/engine/fsa.ts#insolvencyRecovery:273-287` | source-verified |
| Feeds payout | Same | Same | `terminalSettlementPayout` | `creditorSettled = recovered`; `residualAssets = assets - recovered`; `payout = settled ? max(0, min(gross, residualAssets)) : 0` | - | - | - | - | `src/farmbench/engine/scoring.ts#terminalSettlementPayout:1767-1785` | source-verified |
| Posting | none from tools | - | `terminalSettlementPosting` in the season attempt | Debit cash / credit capital_gains for the payout only on the forced basis | End of season | Attempt manifest | - | Ledger entries in the manifest | `src/farmbench/season/attempt.ts#terminalSettlementPosting:155-190`; call at `:556` | source-verified |
| Agent operation | `get_insolvency_status` | Read-only | - | No tool runs `terminalSettlementPayout` for effect | - | - | `advisoryOnly: true` | - | `src/farmbench/tools/registry/finance.ts:1695` | source-verified |

## Walk decision

- `insolvencyRecovery` computes a single recovery amount feeding
  `terminalSettlementPayout`: **present** (source-verified).
- Agent-operable: **no** (FSA-01) - the settlement is run by the harness at season
  end, not through a public tool.
- Fully functional as a computation: **yes**; as an agent loop: **no**.
