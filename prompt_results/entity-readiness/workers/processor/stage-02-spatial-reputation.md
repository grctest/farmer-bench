# Stage 02 - Reputation write and read-back (stages 4-5)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Spatial and setback interaction (welfare standing -> later sale)

**Verdict: fully functional.**

- "Spatial" does not apply: the processor is a reputation counterparty, not a
  neighbour; no distance/bearing/sensitive-crop/water flag is read or fabricated.
- The required seam is the standing write and its later read:
  `recordWelfareReputation` -> `recordProcessorStanding`
  (`engine/reputation.ts:438-455,322-352`) writes the base `processor` key;
  the next `send_to_processing` reads `getBuyerStanding` -> 
  `resolveProcessorReputationKey` (`engine/buyer-standing.ts:40-52`;
  `engine/reputation.ts:360-367`) and applies the price/terms multipliers
  (`registry/markets.ts:1400-1412,1804`).
- The write and read therefore agree through the documented fallback, even
  though the catalog per-id key stays empty (PR-M1).

## Stage 5 - Reputation consequences

**Verdict: fully functional.**

- The right key is written for this entity: `recordWelfareReputation` ->
  `recordProcessorStanding` -> `processor` (`engine/reputation.ts:322-352,438-455`).
  The clawback path (`registry/programs.ts:1788`) writes the same key.
- A later interaction reads the updated standing: `get_reputation('processor')`
  returns score/band (`registry/community.ts:417-475`), the observation
  publishes processor standing (`engine/observe-views.ts:1571-1600`), and the
  next processing delivery prices it.
- `recordCommunityReputation` and `landlordReputationKey` do not apply to this
  entity; `recordViolationReputation` is the regulator's key, not the processor's.

## Evidence matrix

| Stage | Tool | Handler | Engine mutation | Persisted | Invariant | Evidence |
|---|---|---|---|---|---|---|
| 4 | `send_to_processing` | `registry/markets.ts:1390` | `recordWelfareReputation` | reputation graph | score clamp 0..100 | source-verified |
| 5 | `get_reputation` | `registry/community.ts:417` | none (read) | reputation graph | band bounds | source-verified |
