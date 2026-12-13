# Stage 4 - Consequence

Does a contamination event or neighbour complaint follow from the computed share, with a
specific enabling tool?

**Verdict: NO.** The share is never computed live, and even the notice carries no priced
consequence.

## What exists

- The `YARD_RUNOFF_TO_DITCH` notice (`src/farmbench/engine/automation.ts`, lines 384-402)
  would be emitted for routed fields, but it is unreachable (stage 2) and is notice-only:
  it posts no cash, no standing change and no compliance violation.
- `contaminationRisk` is never read anywhere outside `tile-drainage.ts`; only
  `routedToDitch` is consumed.
- The community complaint engine does derive a `runoff` complaint, but from a different
  source: eroding fields (`erosionLossKgHa > 25`) and `manure_runoff` compliance violations
  (`src/farmbench/engine/community.ts#causalComplaintSignals`, lines 1058-1086), filed
  nightly through `communityComplaintsNight` (`src/farmbench/engine/finance-system.ts`,
  line 171). Yard runoff does not enter it.
- No enabling tool is published for containing a yard.

## Why it matters

The lens's causal chain (rain -> uncontained yard -> ditch -> contamination -> complaint or
cost) is broken at two points: the routing never fires, and the risk number has no
consumer. An agent cannot lose standing or money from yard runoff today, so there is no
incentive to contain the yard (YRD-03).

## Fix sketch

1. Wire containment state into the Night caller (YRD-01).
2. Feed `contaminationRisk` into `causalComplaintSignals` as a `runoff` complaint signal
   (magnitude from the risk), or post a compliance violation with a fine.
3. Publish an enabling tool (`manage_water_ops action=contain_yard` or similar) on the
   notice and in the readout.

## References

- Design intent: `lat.md/community-welfare.md#Community standing`.
- Source: `src/farmbench/engine/community.ts#causalComplaintSignals`,
  `src/farmbench/engine/automation.ts#advanceDrainageNight`.
