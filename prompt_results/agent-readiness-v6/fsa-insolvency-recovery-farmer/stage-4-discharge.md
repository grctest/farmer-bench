# Stage 4 — Discharge

`debtDischarge` clears eligible debt once with no negative remainder and the terminal ledger balances. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass via harness | `TerminalSettlement.insolvency.dischargedCents` |
| Reachable | Pass | remaining debt after each asset-class recovery |
| Executed | Pass | `debtDischarge:192-207` called per recovery bucket |
| Effective | Pass | `remainingDebtCents` never negative; `dischargedCents ≤ owed` |
| Observable | Fail via tools | no agent tool exposes discharge (FSA-01) |
| Settled/durable | Pass | terminal posting balances; no second discharge |
| Repeatable | Pass | harness posts once per forced attempt |

## Complete trace

- **Public tool / action:** none; season harness only.
- **Registration / predicate:** `terminalSettlementPosting` forced-basis gate (attempt.ts:159).
- **Handler:** `insolvencyRecovery:236-243` loops recoveries calling `debtDischarge(remaining, recovered)`.
- **Engine mutation:** `debtDischarge:202-206` returns `{remainingCents: owed − discharged, dischargedCents: min(owed, recovered)}`.
- **Scheduler / Night:** terminal settlement only.
- **Persisted state / invariants:** ledger always balanced; `assertStateInvariants`.
- **Observation / alert:** harness result only.
- **Ledger / NAV:** one terminal `cash`/`capital_gains` posting; no mint.
- **Source symbols:** `fsa.ts#debtDischarge:192`; `scoring.ts#terminalSettlementPayout:1336`; `season/attempt.ts:158`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`, `get_insolvency_status`, `terminalSettlementPosting`. Historical stage analysis above is retained.
