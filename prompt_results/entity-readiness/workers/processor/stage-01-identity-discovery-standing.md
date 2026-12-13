# Stage 01 - Identity, discovery and standing (stages 1-3)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity and catalog

**Verdict: partially functional.**

- `COUNTERPARTY.processor = 'processor'` (`engine/reputation.ts:16-43`) is
  seeded at 50 by `createReputationState` (`:533-541`).
- The markets catalog declares two processors, each with a `reputation_key`:
  `prairie_processing` -> `processor:prairie_processing` and `county_lockup` ->
  `processor:county_lockup` (`catalog/data/markets/markets.json:2-14`).
- `processorReputationKey` derives `processor:<id>`
  (`engine/reputation.ts:354-358`) and `resolveProcessorReputationKey` returns
  it only when the record already exists, else the base `processor` key
  (`:360-367`).
- No source seeds or writes the per-id keys: `recordProcessorStanding` without a
  processor id writes the base key (`:322-352`), and every caller omits the id
  (`recordWelfareReputation` `:438-455`; clawback
  `registry/programs.ts:1788`). The catalog's reputation key is dead data
  (PR-M1).

## Stage 2 - Discovery and interaction

**Verdict: fully functional.**

- Discovery: `get_market_standing` (`registry/market-channels.ts:441`) and
  `get_reputation('processor')` (`registry/community.ts:417`), plus the
  observation buyer-terms block (`engine/observe-views.ts:1571-1600`).
- Interaction: `send_to_processing` (`registry/markets.ts:1390-1990`) resolves
  the first catalog processor, reads `getBuyerStanding`, checks
  `buyerStandingBlock`, validates the herd/species/head count, checks processor
  slot capacity, computes welfare and payout, books a receivable and schedules
  the pickup-day collection.
- No spatial interaction exists or is claimed: the processor is a counterparty
  key, not a neighbour with distance/bearing/water flags.

## Stage 3 - Standing and effect

**Verdict: fully functional.**

- Standing machinery is bounded and persisted: `DEFAULT_REPUTATION_SCORE`,
  `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`,
  `adjustReputation` (`engine/reputation.ts:55,99-117,208-260`).
- Standing changes real economics at `send_to_processing`: the payout is
  multiplied by `processorStanding.priceMultiplier` (`registry/markets.ts:1804`)
  and the settlement lag is `14 / termsMultiplier` days (`:1410-1412`), while a
  blacklisted processor blocks the delivery (`:1401-1409`).
- Welfare writes standing: `recordWelfareReputation` maps welfare >= 50 to
  +1..3 and below 50 to -1..-5 (`engine/reputation.ts:438-455`).
- No caller can inject standing: the handler never reads a caller score and the
  payout is engine-derived.

## Evidence matrix

| Stage | Tool | Registration | Handler | Mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `get_reputation` | `registry/community.ts:417` | neighbour/generic branch | none | reputation graph | band | source-verified |
| 2 | `send_to_processing` | `registry/markets.ts:1390` | same | receivable, inventory, standing | `scheduled`, `processorSlotLedger`, reputation | `get_market_standing` | source-verified |
| 3 | `send_to_processing` | same | `:1800-1910` | `recordWelfareReputation` | reputation graph | payout/standing delta fields | source-verified |
