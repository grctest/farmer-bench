# Stage 5 — Reputation

`get_market_standing` (`*`) and `get_reputation` (`*`); sale/default/delivery-miss effects into buyer standing, price and terms.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `market-channels.ts:388`; `community.ts:406` |
| Reachable | pass | `phase: '*'` |
| Executed | pass | `recordSaleReputation` used by sale paths; `getReputationScore` read by settlement |
| Effective | pass | reputation-priced settlement live (prior V30-01 resolved) |
| Observable/recoverable | pass | standing band + score published |
| Settled/durable | pass | standing persisted in `marketSalePaths` |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: two read tools.
- Registration/availability: one each.
- Handler: `marketsToolEntries` / `community`.
- Engine mutation: `recordSaleReputation` on sale/miss.
- Scheduler/Night caller: `applyDeliveryWindowMisses` lowers standing (`market-system.ts:919-922`).
- Persisted state/invariants: counterparty standing.
- Observation/alert: `get_market_standing`, `get_reputation`.
- Ledger/NAV: price effect.
- Source symbols: `recordSaleReputation` `engine/reputation.ts`; `getReputationScore` same file.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).
