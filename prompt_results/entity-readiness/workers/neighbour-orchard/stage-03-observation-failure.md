# Stage 03 - Observation, alerts and failure recovery (stages 6-7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Observation and alerts

**Verdict: fully functional.**

- `get_community` discloses the orchard's standing, band, complaints, distance
  and bearing (`registry/community.ts:486`; `engine/community.ts:476-560`), and
  `get_reputation('neighbour:neighbour-orchard')` shows score, band and terms
  multiplier (`registry/community.ts:425-450`).
- `buildObservation` carries the aggregate community block
  (`communityObservationBlock`, `engine/community.ts:1285-1320`: average
  standing, band, complaint chain, neighbour count) plus the food-bank intake.
  Per-neighbour detail is one `get_community` call away.
- Complaint notices surface as alerts with `enablingTool: respond_to_complaint`
  (`communityAlerts`, `engine/community.ts:1517-1544`), and the complaint chain
  lists kind, source and neighbour id (`:1216-1285`).
- Minor drift: `complaintChain.standingDelta` reports the default-magnitude
  delta, not the actually applied one - NO-L2.

## Stage 7 - Failure modes and recovery

**Verdict: partially functional.**

| Named failure | Behaviour | Guard |
|---|---|---|
| Missing counterparty key | `get_reputation('neighbour-orchard')` returns a neutral default, not the real standing (NO-M3) | Misleading, not destructive |
| Out-of-range standing | `adjustNeighbourStanding` clamps 0..100 (`engine/community.ts:570-600`) | Safe |
| Blocked sale on low standing | Neighbour trades never blacklist: `trade_with_neighbour` has no standing block, only price multipliers (`registry/community.ts:880-1155`) | Not a hard block; low standing just pays less |
| Missed lease notice | Not applicable: the orchard is not a lessor | N/A |
| Caller-forged band | Standing is read from state; no tool accepts a standing argument (`get_reputation` ignores nothing because it takes no standing) | Safe |
| Share-equipment loop | Lend -> return -> lend repeats for cash and standing (NO-M1) | **Unsafe: money mint** |
| Borrow direction | Pays the fee and creates a loan record but no machine enters the fleet (NO-M2) | Cost without capability |

Recovery paths: `respond_to_complaint` to mitigate complaints
(`registry/community.ts:1748`), `trade_with_neighbour`/`return_equipment` to
raise standing, and `get_community` to see the band. No recovery is needed for
the mint because it should not exist.
