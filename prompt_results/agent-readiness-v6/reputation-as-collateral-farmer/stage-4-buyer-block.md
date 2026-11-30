# Stage 4 — Buyer block

`buyerStandingBlock` refuses a sale at a suspended/blacklisted buyer and returns the specific `appeal_contract_default` enabling tool, which is a registered tool. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buyerStandingBlock` used across spot, direct, elevator, co-op, logistics, contracts |
| Reachable | Pass | blacklist arises from contract default or persisted `blacklistedBuyers` |
| Executed | Pass | `buyer-standing.ts:129-136` returns `BUYER_SUSPENDED` + enabling tool |
| Effective | Pass | sale refused before quote/ledger at market-system.ts:1145 and other outlets |
| Observable | Pass | `get_market_standing`, `observe-alerts.ts:1928` name appeal tool |
| Settled/durable | Pass | blacklist/default persisted in reputation + marketSalePaths |
| Repeatable | Pass | clear holding action `appeal_contract_default` registered at registry/market-channels.ts:141 |

## Complete trace

- **Public tool / action:** `appeal_contract_default` (registry/market-channels.ts:141) is the returned enabling tool; also present in `registry.ts:327` schema fallbacks.
- **Registration / predicate:** `buyerStandingBlock` imported by `market-system.ts`, `marketing-contracts.ts:1019`, `registry/community.ts:439`, `registry/logistics.ts:1431`, `registry/market-channels.ts`.
- **Handler:** `buyer-standing.ts:129` → `getBuyerStanding(...).blacklisted` (band `blacklisted` or persisted blacklist).
- **Engine mutation:** none in the block itself; sale handlers return the block code with no state change.
- **Scheduler / Night:** no Night caller needed; blacklist persists from default settlement.
- **Persisted state / invariants:** `state.reputation`, `marketSalePaths.blacklistedBuyers`.
- **Observation / alert:** `observe-alerts.ts:1928` publishes the appeal path.
- **Ledger / NAV:** refused sale posts nothing; appeal path may restore standing through documented action.
- **Source symbols:** `buyer-standing.ts#buyerStandingBlock:129`, `#getBuyerStanding:81`; `registry/market-channels.ts#appeal_contract_default:141`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `requestConsultation`, `reputationServiceFeeMultiplier`, `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorStandingView`. Historical stage analysis above is retained.
