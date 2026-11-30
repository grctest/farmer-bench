# Stage 2 — Priority

`liquidationPriority` orders asset classes and is consumed by `insolvencyRecovery`; no tool exposes the priority order to the agent. Evidence: **source-verified**. Finding: FSA-01.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Fail | no tool returns liquidation order or priority |
| Reachable | Pass | terminal settlement builds recoveries by asset bucket |
| Executed | Pass | `insolvencyRecovery:233-235` sorts keys by `liquidationPriority` |
| Effective | Pass | order determines how recoveries discharge debt |
| Observable | Fail | priority only visible inside `TerminalSettlement.insolvency` (harness result) |
| Settled/durable | Pass | result computed at terminal posting |
| Repeatable | Pass | deterministic sort using stable object keys |

## Complete trace

- **Public tool / action:** none; the only FSA tool is advisory `get_fsa_payment`.
- **Registration / predicate:** `insolvencyRecovery` imported by `scoring.ts:29`, not by any tool registry.
- **Handler:** `terminalSettlementPayout:1336-1385` builds `recoveriesCents` from forced-liquidation NAV buckets (cash, equipment, land, livestock, inventory).
- **Engine mutation:** `liquidationPriority:177-189` maps cash→1, equipment→2, land→3, livestock→4, inventory→5, unknown→99; `insolvencyRecovery:222-251` sorts and walks recoveries.
- **Scheduler / Night:** `season/attempt.ts#terminalSettlementPosting:158` calls payout once on forced basis.
- **Persisted state / invariants:** forced-liquidation NAV breakdown.
- **Observation / alert:** not tool-observable (FSA-01).
- **Ledger / NAV:** one terminal posting from residual assets.
- **Source symbols:** `fsa.ts#liquidationPriority:177`, `#insolvencyRecovery:222`; `scoring.ts#terminalSettlementPayout:1336`; `season/attempt.ts:158`.
- **Evidence class:** source-verified; committed-artifact for the documented asset-order design.

## Note

The prompt's creditor-class priority expectation (secured/FSA/unsecured) is not implemented; documented design is asset-class ordering. Recorded as design mismatch, not a defect.

## Renewal (current source)

Renewed 2026-11-30: FSA-01 resolved — read-only `get_insolvency_status` publishes priority/recovery/discharge. Current symbols: `insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`, `get_insolvency_status`, `terminalSettlementPosting`. Historical stage analysis above is retained.
