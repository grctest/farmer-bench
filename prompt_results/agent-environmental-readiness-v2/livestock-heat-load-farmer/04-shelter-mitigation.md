# Stage 4 - Shelter mitigation

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#mitigateThermalLoad({thermalMortality, thermalHealthPenalty, tMaxC, shelterKind})`
  returns reduced mortality and health penalties, and the Night tick applies them
  (`livestock-tick.ts` lines 245-250) before the production factor is computed.
- `shelterThermalRelief(kind)` publishes per-shelter cold/wind relief, and the
  same relief cuts wind-chill penalties.
- Housing kinds carry heat-relevant trade-offs (free-range 1.08x feed and 20
  welfare points, confinement 1x feed, 2c/head/day and 12 welfare points,
  `lat.md/community-welfare.md#Housing and pasture`), and the welfare index
  prices facilities (bunk, trough, creep) and space.
- Automated ventilation/fans exist as automation assets with real Night effects
  (`applyAutomationEffect` ventilation), and `set_milking`-style rules are
  agent-controlled.

## Gaps for an agent

- The relief is a fixed per-shelter constant, not scaled to whether shade or a
  fan is installed and running; the agent buys a housing kind rather than a
  cooling action per day (Medium).
- There is no per-herd cooling action with a cost and a measured relief (e.g.
  sprinklers), so the "deploy cooling" leg is thin.

## Verdict

**Functional**: shelter mitigation mutates the herd's thermal outcome.
