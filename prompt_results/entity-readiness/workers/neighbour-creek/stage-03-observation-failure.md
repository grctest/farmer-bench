# Stage 03 - Observation, alerts and failure recovery (stages 6-7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Observation and alerts

**Verdict: fully functional.**

- `get_community` reports the creek's standing, band, complaints, distance and
  bearing (`registry/community.ts:486`; `engine/community.ts:476-560`).
- `get_drift_risk` reports the drift risk, the hold/proceed decision, the
  water-setback gate result and all neighbour rows, with `enablingTool:
  spray_field` (`registry/community.ts:1864-1920`).
- `buildObservation` carries the aggregate community block (average standing,
  band, complaint chain, counts) from `communityObservationBlock`
  (`engine/community.ts:1285-1320`).
- Complaint notices become alerts with `respond_to_complaint` as the enabling
  tool (`engine/community.ts:1517-1544`).

## Stage 7 - Failure modes and recovery

**Verdict: partially functional.**

| Named failure | Behaviour | Guard |
|---|---|---|
| Missing counterparty key | `get_reputation('neighbour-creek')` returns a neutral default instead of persisted standing (NC-M3) | Misleading, not destructive |
| Out-of-range standing | `adjustNeighbourStanding` clamps 0..100 (`engine/community.ts:570-600`) | Safe |
| Blocked sale on low standing | No sale outlet addresses the creek; trade is ineligible by kind | N/A |
| Missed lease notice | Not applicable: the creek is not a lessor | N/A |
| Caller-forged band | No tool accepts a standing band; reads come from state | Safe |
| Caller-declared water distance | `set_field_setbacks` can shadow the 0.4 km catalog distance (NC-M1) | **Unsafe: compliance input forged** |
| Advisory-only setback | The 30 m gate has no enforcing consumer (NC-M2) | No consequence |

Recovery: `respond_to_complaint` pays a priced mitigation and restores up to 12
standing (`registry/community.ts:1748-1860`); `get_drift_risk` shows the risk
before spraying; drying/wind waiting is actionable.
