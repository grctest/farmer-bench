# Stage 03 - Observation, alerts and failure recovery (stages 6-7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Observation and alerts

**Verdict: fully functional.**

- `get_community` discloses the town's standing, band, complaints, distance and
  bearing (`registry/community.ts:486`; `engine/community.ts:476-560`).
- `buildObservation` carries the aggregate community block (average standing,
  band, complaint chain, neighbour count) from `communityObservationBlock`
  (`engine/community.ts:1285-1320`).
- Complaint notices become alerts with `respond_to_complaint`
  (`engine/community.ts:1517-1544`).
- Donation capacity is visible: remaining intake units and the recorded
  donations are returned by `get_community`
  (`engine/community.ts:538-548`).

## Stage 7 - Failure modes and recovery

**Verdict: partially functional.**

| Named failure | Behaviour | Guard |
|---|---|---|
| Missing counterparty key | `get_reputation('neighbour-town')` returns a neutral default instead of persisted standing (TWN-M2) | Misleading, not destructive |
| Out-of-range standing | `adjustNeighbourStanding` clamps 0..100 (`engine/community.ts:570-600`) | Safe |
| Blocked sale on low standing | No sale outlet addresses the town; trade ineligible by kind | N/A |
| Missed lease notice | Not applicable: the town is not a lessor | N/A |
| Caller-forged band | No tool accepts standing; reads come from state | Safe |
| Share-equipment lend/return | Repeats for cash and standing (TWN-C1) | **Unsafe: money mint** |

Recovery: `respond_to_complaint` mitigates complaints for cash and restores up
to 12 standing (`registry/community.ts:1748-1860`); donations raise standing;
`get_community` shows the band and intake remaining.
