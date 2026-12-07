# Stage 1: Identity and catalog

**Verdict: PASS.** `COUNTERPARTY.processor` is a real published key, pre-seeded in the reputation graph, and the processor catalog id resolves into the same authority.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Key exists | PASS | `COUNTERPARTY.processor = 'processor'` (`src/farmbench/engine/reputation.ts:18-42`) |
| Pre-seeded | PASS | `createReputationState(Object.values(COUNTERPARTY))` (`:483-491`) |
| Per-entity key helper | PASS | `processorReputationKey(id)` → `processor:<id>` (`:320-324`) |
| Resolution falls back to base | PASS | `resolveProcessorReputationKey` (`:326-335`) |
| Catalog processor id used | PASS | `context.catalog.markets.processors?.[0]?.id` (`src/farmbench/tools/registry/markets.ts:1312`) |
| Counterparty classification | PASS | `counterpartyKind('processor') → 'buyer'` (`src/farmbench/engine/negotiation.ts:40-49`) |
| Persisted, not display-only | PASS | `state.reputation.counterparties['processor']` |

## Trace

- Public tools: `send_to_processing`, `get_reputation('processor')`, `get_market_standing`.
- Registration: `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts:1301-1309`).
- Handler: buyer-standing resolution (`src/farmbench/engine/buyer-standing.ts:38-54`).
- Engine mutation: standing record on `FarmState.reputation`.
- Persisted state: `CounterpartyReputationState`.
- Observation: `buyerTerms` (`src/farmbench/engine/observe-views.ts:1491-1511`); reputation list (`:3699-3708`).
- Ledger / NAV: stage 8.
