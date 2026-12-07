# Stages 1–2: orientation and reputation state

## Stage 1 — Orientation

**Verdict: functional.**

The sales observation slice publishes, per counterparty: `counterpartyId`, applied `score`, `band`, `priceMultiplier`, `termsMultiplier`, `reputationScore`, `deliveryStanding`, `blacklisted`, `rawScore`, and `enablingTool: 'get_market_standing'` (`src/farmbench/engine/observe-views.ts:1226-1243`). The `BuyerStanding` it reads is derived from persisted state by `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:100-145`). So an agent can see scores, terms and blacklist status before a sale.

## Stage 2 — Reputation state (`COUNTERPARTY`)

**Verdict: functional.**

`COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-42`) is a set of stable string keys (`elevator`, `elevator-staff`, `processor`, `landlord`, `input_supplier`, ...). Records are persisted in `state.reputation.counterparties` (`src/farmbench/engine/state/types.ts:470`), seeded by `createReputationState` (`reputation.ts:483-491`) with `DEFAULT_REPUTATION_SCORE = 50` (`:71`). Writes go through the single bounded `adjustReputation` (`:205-253`), clamped to 0..100 (`:494-500`). The agent can observe it (stage 1) and can change it indirectly through actions that call the writers (`recordSaleReputation`, `recordDefaultReputation`, `recordViolationReputation`, ...).

### Evidence matrix

| Check | Symbol | Source | Class |
|---|---|---|---|
| Observable standing | `buildSalesObservationSlices` | `observe-views.ts:1226` | source-verified |
| Persisted state | `ReputationState` | `state/types.ts:470` | source-verified |
| Seeded keys | `COUNTERPARTY` | `reputation.ts:18` | source-verified |
| Bounded writer | `adjustReputation` | `reputation.ts:205` | source-verified |
