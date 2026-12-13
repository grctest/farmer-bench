# Stage 2 - Apiary siting and housing

## Verdict

**Partially functional.** Siting is persisted, priced and reaches colony health; water is a real consumable. Drift exposure exists on the apiary path, but the site-kind seam is only written by move/placement tools, and there is no predator interaction with hives.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees` actions `place`, `reposition`, `water`; `get_bee_treatment_guard` reports hive state | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | source-verified |
| Reachable | Placement requires a colony, a valid `site` (`yard`/`near_bloom`/`spray_adjacent`) and a worker available for 1-2 h; `place` refuses a second configuration (`placementConfigured`) | `manageBeesPlace`, `manageBeesReposition`, `beeChoreBlocked` | source-verified |
| Executed | Placement writes `placement`, `placementFactor`, `placementConfigured`, `geographyBasis`; `reposition` also posts a move cost; both apply `hiveMoveStress` | `src/farmbench/engine/bees.ts#hiveMoveStress`, `manageBeesPlace`, `manageBeesReposition` | source-verified |
| Effective - drift | The apiary tick rolls drift only when a spray work order is active: `beeDriftExposureFactor` x catalog probability 0.1, health loss 5, once per colony-day, skipped when a pollinator notice coordinates the spray | `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (called in `createApiarySystem`) | source-verified |
| Effective - siting hazard | `assessHiveSiting` converts `stock_route`/`water_point`/`spray_adjacent` into colony health cost, livestock health cost and a bounded hazard factor; the hazard multiplies nectar and hive value | `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (called in `createApiarySystem`) | source-verified |
| Effective - water | Every tick draws 1 L from `colony.waterL` (default 4); empty reserve halves nectar and costs 0.5 health. `water` hauls up to 300 L at 2c/L with a once-per-colony-day idempotency key | `src/farmbench/engine/bees.ts#consumeColonyWater`, `manageBeesWater` | source-verified |
| Observable | `apiaryAlerts` publishes water stress, siting hazard, mite, smoke, feed ETA, withdrawal, starvation, split due and dead colony; observation publishes `driftGeometry`, `sitingHazardFactor`, `waterL` | `src/farmbench/engine/bees.ts#apiaryAlerts`, `src/farmbench/engine/observe-views.ts` | source-verified |
| Settled/durable | `sitingHazardFactor` is persisted each tick and used in `valueCents`; water is persisted on the colony | `createApiarySystem` | source-verified |
| Predation | `predationRisk` only takes a `HerdState`; no apiary/hive caller exists | `src/farmbench/engine/predation.ts#predationRisk` | source-verified (HB-12) |

## Trace

Placement is a three-input decision: `site` (catalog placement factor, 1.15 near bloom), `geographyBasis` derived only from persisted landscape seams (`apiaryGeographyFromLandscape`), and optional briefing fields (`fieldId`, `siteKind`, `standId`, `standPlanId`, `waterCheckPassed`). Caller-supplied geography arguments (`distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak`) are explicitly echoed as ignored. The tick then reads the seam: `assessHiveSiting(seam.siteKind)` prices stock-route/water/spray sites; `beeDriftExposureFactor` rolls spray drift; `consumeColonyWater` draws water. All three feed the same `colony` record.

Best siting is therefore a `near_bloom` placement with a stand plan, water check passed and a linked bloom field; worst is `spray_adjacent` beside a spray order with no coordination, a stock-route seam, and an empty water reserve.

## Findings

- **HB-12 (Low)** - hives have no predation seam (bears/raccoons/skunks are a real apiary risk and the predation engine has no apiary path).
