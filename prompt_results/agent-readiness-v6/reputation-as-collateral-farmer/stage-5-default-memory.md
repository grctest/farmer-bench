# Stage 5 — Default memory

`recordDefaultReputation` increments a persisted `defaults` count and applies a 25/30-point hit; no caller-facing tool can set a score or clear the record. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_reputation` publishes defaults/violations beside score |
| Reachable | Pass | `marketing-contracts.ts:941,1281` and `credit.ts:495` call it on real defaults |
| Executed | Pass | `adjustReputation` writes `defaults + 1` when reason contains `default` |
| Effective | Pass | score hit feeds buyer standing, blacklist and price multiplier |
| Observable | Pass | `get_reputation`, `get_market_standing` |
| Settled/durable | Pass | `state.reputation` survives tick and year boundary |
| Repeatable | Pass | no public clear/reset tool; only documented appeal path can rebuild |

## Complete trace

- **Public tool / schema:** `get_reputation` (read-only); appeal via `appeal_contract_default`.
- **Registration / predicate:** `communityToolEntries` and market-channels entries.
- **Handler:** default is recorded by engine settlement, not a caller tool: `marketing-contracts.ts#recordDefaultReputation` and `credit.ts:495`.
- **Engine mutation:** `reputation.ts#recordDefaultReputation:255-267` → `adjustReputation:199` with `defaults + (reason.includes('default') ? 1 : 0)` (line 227).
- **Scheduler / Night:** settlement/Night lifecycle invokes default recording; standing persists.
- **Persisted state / invariants:** `state.reputation.counterparties[id]` with `defaults`.
- **Observation / alert:** `reputationReport`, blacklist alerts with appeal enabling tool.
- **Ledger / NAV:** default posts its own loss/penalty; reputation hit changes future prices only.
- **Source symbols:** `reputation.ts#recordDefaultReputation:255`, `#adjustReputation:199`; `marketing-contracts.ts:941`, `:1281`; `credit.ts:495`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `requestConsultation`, `reputationServiceFeeMultiplier`, `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorStandingView`. Historical stage analysis above is retained.
