# Weed-tool ladder and resistance — verification record

## Fixed evidence setup
- Seed: **42** · Ruleset: **current** · Opening scenario: **standard diversified farm** · Horizon: **365 days**

## Verified (source-verified)
- `resistanceFactorAfterSpray` + constants (`src/farmbench/engine/application-constraints.ts:1794-1826`).
- `resistanceStampAfterPass` (`application-constraints.ts:1835-1859`).
- `fieldMoaResistance` and its callers (`engine/agronomy.ts:617-726`; `:663`, `:714`).
- Mechanical stamp path (`engine/crop-operations.ts:149-249`, `1632-1709`).
- Spatial resistance (`engine/spatial-nutrients-spray-health.ts:205`, `861-865`, `880`).
- Projection and absence of production callers (`engine/pests.ts:1192-1227`).
- Spray gate and scouting gate (`tools/registry/field-work-resistance.ts:24`, `31-34`, `120-269`).
- Ladder + economics + settlement (`application-constraints.ts:911-966`, `1620-1630`;
  `agronomy.ts:770-812`, `2156-2169`).
- Observation (`engine/observe-alerts.ts:2148-2162`; `tools/registry/observability.ts:408`, `421-432`).
- Invariant (`engine/state/invariants.ts:637-640`).

## Could not verify
- Runtime resistance trajectory over 365 days (not authorized).
- Whether completed work orders are ever pruned at runtime (WR-05 dependency).
- Economic magnitude of resistance-driven yield loss.

## Queries used (no shell)
`resistanceFactorAfterSpray|weedToolDecision|WEED_TOOL_ECONOMICS`,
`projectResistanceTrajectory|fieldMoaResistance|carryoverPlantBackMet|weedChargeMemo`,
`resistanceByMoa|weedResistance|fieldMoaResistance`.

## Evidence-class summary
- source-verified: all material claims.
- committed-artifact / runtime-probed / historical: none.
