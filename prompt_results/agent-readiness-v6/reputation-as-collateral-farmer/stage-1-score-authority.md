# Stage 1 - Score authority

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. Runtime not re-probed.

## Trace

| Link | Symbol | Evidence |
|---|---|---|
| Score read | [[src/farmbench/engine/reputation.ts#getCounterpartyReputation]] -> `getReputationScore` (`reputation.ts:144-163`) | source-verified |
| Multiplier authority | [[src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers]] (`reputation.ts:192-202`) | source-verified |
| Only writer | `adjustReputation` (`reputation.ts:208-261`), called by sale/default/violation/lease/consult/co-op/community/finance paths | source-verified (38 call sites found) |
| Public readout | `get_reputation` ([[src/farmbench/tools/registry/community.ts#communityToolEntries]], `community.ts:410`) | source-verified |

## Assessment

- Exposed: one tool entry; the readout takes a counterparty id.
- Reachable: neutral 50 when unseen (`DEFAULT_REPUTATION_SCORE`), clamped 0..100.
- Executed: every multiplier is a pure function of the persisted score; no
  handler path accepts a caller score/band/multiplier (the schema fallbacks
  reject price-style args, and `getBuyerStanding` never reads a caller value).
- Effective: the score changes price/terms multipliers (see stages 2-3).
- Observable: bands (`trusted` >= 85, `good`, `neutral`, `watch`,
  `blacklisted` < 15) are published by `reputationBand`.
- Durable: reputation lives in `state.reputation.counterparties`, so it
  persists across ticks and years by construction.
- Gap: no runtime verification of persistence across the year boundary.
