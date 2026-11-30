# Stage 1 — Score authority

`counterpartyReputationMultipliers` derives every multiplier from the persisted reputation record; no tool accepts a caller score or band. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_reputation` (community registry:289) and `get_market_standing` readouts |
| Reachable | Pass | real sales, defaults, filings and consults write reputation |
| Executed | Pass | `counterpartyReputationMultipliers` (reputation.ts:183) reads `getReputationScore` |
| Effective | Pass | `reputationPriceMultiplier`/`reputationTermsMultiplier` bound ±5%/±10% |
| Observable | Pass | `get_reputation` publishes score, band, defaults, violations |
| Settled/durable | Pass | `state.reputation.counterparties` persists across ticks/year |
| Repeatable | Pass | bounded clamping; no caller-supplied score accepted |

## Complete trace

- **Public tool / schema:** `get_reputation` (order 83, phase `*`) returns per-counterparty graph; `get_market_standing` returns resolved buyer standing.
- **Registration / predicate:** `communityToolEntries` (registry.ts:194) and market-channels entries; provider-visible schemas; `invokeTool`.
- **Handler:** `registry/community.ts:295-350` reads `getCounterpartyReputation`/`reputationReport`; no score argument is accepted.
- **Engine mutation:** `adjustReputation` (reputation.ts:199-242) is the single writer, bounded and deterministic; `recordSaleReputation:245`, `recordDefaultReputation:255`, `recordViolationReputation:270`, `recordInputSupplierStanding:333`.
- **Scheduler / Night:** reputation persists through Night passes; no manual reset tool.
- **Persisted state / invariants:** `state.reputation.counterparties` with `score/defaults/violations/lastUpdate*`.
- **Observation / alert:** `reputationReport`, `get_reputation`, `get_market_standing`.
- **Ledger / NAV:** reputation itself posts no cash; it prices sales/fees in later stages.
- **Source symbols:** `reputation.ts#counterpartyReputationMultipliers:183`, `#getReputationScore`, `#adjustReputation:199`; `buyer-standing.ts#buyerStandingKey:31`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `requestConsultation`, `reputationServiceFeeMultiplier`, `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorStandingView`. Historical stage analysis above is retained.
