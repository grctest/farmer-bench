# Stage 3 — Recovery

`insolvencyRecovery` computes one recovery from creditor truth at terminal settlement; the result is single and feeds `terminalSettlementPayout`, but has no agent-facing tool. Evidence: **source-verified**. Finding: FSA-01.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Fail | no `get_insolvency_status` tool |
| Reachable | Pass | forced-liquidation terminal settlement builds real asset buckets |
| Executed | Pass | `insolvencyRecovery` called once in `terminalSettlementPayout:1353` |
| Effective | Pass | `recoveredCents` caps payout via residual assets |
| Observable | Fail | only harness-level `TerminalSettlement` result |
| Settled/durable | Pass | one ledger posting by `terminalSettlementPosting` |
| Repeatable | Pass | a second recovery cannot be collected; harness posts once |

## Complete trace

- **Public tool / schema:** none for recovery; `get_fsa_payment` is advisory support pricing only.
- **Registration / predicate:** terminal posting gated by `basis === 'forced'` (attempt.ts:159) and liquidation window (`scoring.ts#terminalNavAssessment`).
- **Handler:** `terminalSettlementPayout` computes `assetsCents`, `debtCents`, `recoveriesCents` and calls `insolvencyRecovery`.
- **Engine mutation:** `insolvencyRecovery:222-251` produces `{insolvent, liquidationOrder, recoveredCents, dischargedCents, remainingDebtCents}`; `payoutCents = min(grossPayout, residualAssets)` when settled.
- **Scheduler / Night:** season harness, not a nightly tick tool.
- **Persisted state / invariants:** `TerminalSettlement` result, cash ledger balanced.
- **Observation / alert:** not agent-observable (FSA-01).
- **Ledger / NAV:** `cash` debit / `capital_gains` credit for payout > 0, posted once on forced basis.
- **Source symbols:** `fsa.ts#insolvencyRecovery:222`; `scoring.ts#terminalSettlementPayout:1336`, `:1353`; `season/attempt.ts#terminalSettlementPosting:158`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`, `get_insolvency_status`, `terminalSettlementPosting`. Historical stage analysis above is retained.
