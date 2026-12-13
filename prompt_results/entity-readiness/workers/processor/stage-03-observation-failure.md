# Stage 03 - Observation, alerts and failure recovery (stages 6-7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Observation and alerts

**Verdict: fully functional.**

- `get_market_standing` and `get_reputation('processor')` disclose the score and
  band (`registry/market-channels.ts:441`; `registry/community.ts:417-475`).
- The observation buyer-terms block publishes the processor standing key and
  the applied multipliers with `enablingTool: get_market_standing`
  (`engine/observe-views.ts:1571-1600`).
- Processing deliveries, slot usage and the pickup-day receivable are visible
  through the scheduled items and `get_upcoming_obligations` (receivable
  collection is a scheduled processing item; payables aggregation handles
  scheduled kinds, `engine/finance/obligations-night.ts`).
- `send_to_processing` returns the before/after standing, delta and both
  multipliers, so a standing change is not hidden (`registry/markets.ts:1955-1975`).

## Stage 7 - Failure modes and recovery

**Verdict: fully functional.**

| Named failure | Behaviour | Guard |
|---|---|---|
| Missing counterparty key | Base `processor` key is always seeded; per-id key falls back (PR-M1) | Non-destructive |
| Out-of-range standing | `adjustReputation` clamps 0..100 (`engine/reputation.ts:237-251`) | Safe |
| Blocked sale on low standing | `buyerStandingBlock` -> `BUYER_SUSPENDED` with `appeal_contract_default` or `get_market_standing` (`engine/buyer-standing.ts:160-176`; `registry/markets.ts:1401-1408`) | Specific, pre-mutation |
| Missed lease notice | Not applicable: the processor is not a lessor | N/A |
| Caller-forged band | No tool accepts a score/band; reads come from state | Safe |

Recovery: improve welfare (higher welfare score on the next delivery), wait for
the standing to recover, or appeal a listed blacklist; the refusal returns the
unchanged state.
