# Hive-siting-environmental-hazards farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.**
**Core gap:** stock-route/water-point/sprayer siting hazards and drift are live and costly, but `assessHiveSiting`/`driftDepositionFactor` are pure engine helpers with no tool, so an agent can only discover a lethal site *after* placing hives; no hazard-aware fixed-seed counterfactual is published.

**Lens:** stock routes, water points, sprayer traffic and sensitive neighbours make some sites lethal; siting scores and drift exposure must decide relocation through the public tool surface.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_apiary_quality`, `get_field_status`, alerts.
2. [Siting score](stage-2-siting-score.md) — `assessHiveSiting`, `SITING_STOCK_HAZARD`, `SITING_SPRAYER_ROUTE`.
3. [Water and neighbours](stage-3-water-and-neighbours.md) — `nearestSensitiveNeighbour`, water-point hazard.
4. [Placement and relocation](stage-4-placement-and-relocation.md) — `manage_bees place`, `reposition`, `hiveMoveStress`.
5. [Drift exposure](stage-5-drift-exposure.md) — `driftDepositionFactor` in `createApiarySystem`.
6. [Honey impact](stage-6-honey-impact.md) — colony strength, honey gain, saleable honey.
7. [Profit](stage-7-profit.md) — fixed-seed reward for hazard-aware siting.

## Key design docs and source symbols

- [[lat.md/community-welfare#Community standing]] — sensitive neighbours and complaints.
- [[lat.md/weather#Field weather]] — drift setback/deposition physics.
- [[lat.md/compliance-trade#Application label checks]] — spray setback/buffer rules.
- [[lat.md/livestock#Apiary]] — placement factors, siting grades, move stress.
- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`, `#HiveSitingAssessment`, `#geographyForageFactor`.
- `src/farmbench/engine/bees.ts#createApiarySystem` (siting health/drift settlement), `#apiaryAlerts`.
- `src/farmbench/engine/weather.ts#driftDepositionFactor`, `#driftSetbackDistanceM`, `#fieldLocationFromId`.
- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`, `#manageBeesReposition`.
- `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing`, `#requireStandPlan`.
- `src/farmbench/engine/observe.ts#buildObservation`.

## What works

- `assessHiveSiting` returns real stock/water/sprayer hazard codes, per-tick colony and herd health costs, a bounded `hazardFactor` and `driftExposureFactor` (`apiary-quality.ts:560-671`); the tick applies them to health, nectar, value and notices (`bees.ts:836-1018`).
- Water-point hazard is represented (`SITING_WATER_HAZARD`), and sensitive-neighbour proximity weights the sprayer-route hazard (`community.ts:331-347`; `bees.ts:835-843`).
- `manage_bees place`/`reposition` mutate placement, cost money and apply `hiveMoveStress` (`registry-livestock-bees-actions.ts:50-233,1039-1164`).
- Drift deposition uses real wind/direction/distance/buffer geometry and is consulted by the tick (`weather.ts:1219-1263`; `bees.ts:849-907`).

## What is broken / missing

- No tool exposes `assessHiveSiting` or a candidate-site score; hazards appear only via post-placement observation/alerts.
- `siteKind: 'stock_route'/'water_point'` is accepted via `parseHiveBriefing` but undocumented in the `manage_bees` tool description, and `reposition` overwrites `siteKind` with the placement value.
- No fixed-seed siting counterfactual/driver.

Full findings: [findings-and-fixes.md](findings-and-fixes.md).
