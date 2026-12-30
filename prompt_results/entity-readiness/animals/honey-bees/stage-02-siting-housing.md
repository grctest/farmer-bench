# Stage 2 — Apiary siting and housing (best and worst)

**Verdict: Partially functional.**

Evidence class: `source-verified` only (no runtime probe).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees` actions `place` and `reposition`; read tool `assess_hive_siting` (`domain: apiary`, `phase: *`, read-only); `get_apiary_quality` exposes placement, siting hazard, drift exposure | `apiary.ts`, `registry/quotes.ts`, `registry/foundation.ts` | source-verified |
| Reachable | Placement/reposition require a colony; `assess_hive_siting` works with no colony because it reads nearest sensitive neighbour + `assessHiveSiting` | `quotes.ts#assessHiveSitingTool` | source-verified |
| Executed | `assessHiveSiting(siteKind)` grades `yard`/`near_bloom`/`spray_adjacent`/`stock_route`/`water_point` with per-day colony and herd health cost and `hazardFactor` | `engine/apiary-quality.ts#assessHiveSiting` | source-verified |
| Executed | Placement multiplier: `yard` = 1, `near_bloom` = catalog 1.15 (`apiaryPlacementFactor`), multiplied by `geographyForageFactor`; persisted on the entry (`placement`, `placementFactor`, `placementConfigured`, `geographyBasis`) | `engine/bees.ts#apiaryPlacementFactor`, `apiary-quality.ts#geographyForageFactor` | source-verified |
| Executed | `hiveMoveStress`: unplanned move −3 health; planned night move worked outside evening/night −1; briefed night move 0 | `engine/bees.ts#hiveMoveStress` | source-verified |
| Executed | Daily siting hazard: seam `siteKind` yields `SITING_STOCK_HAZARD` / `SITING_WATER_HAZARD` / `SITING_SPRAYER_ROUTE`; tick applies `colonyHealthPerDay/4` and `sitingHazard` share of nectar | `engine/bees.ts#createApiarySystem` | source-verified |
| Executed | `spray_drift_exposure_probability` (0.1) and `spray_drift_health_loss_points` (5) applied in tick when an active/just-completed spray order overlays a colony's drift exposure and no pollinator notice is active | `engine/bees.ts#createApiarySystem` | source-verified |
| Executed | `consumeColonyWater` draws 1 L/tick from persisted `waterL` (default 4), applies 0.5 health loss and 0.5 nectar factor when dry | `engine/bees.ts#consumeColonyWater` | source-verified |
| Effective | `sitingHazardFactor` reduces nectar flow and hive `valueCents`; `driftExposureFactor` is persisted each tick; `updateColony` folds health/health feedback | `engine/bees.ts#updateColony` | source-verified |
| Observable | `get_apiary_quality` publishes `placement`, `sitingHazardFactor`, `driftExposureFactor`, `waterL`, `waterStressed`, `geographyBasis`; `observe-views` publishes `driftGeometry` (component includes `driftExposureForPlacement`) | `observe-views.ts#apiaryProjections`, `foundation.ts#apiaryQuality` | source-verified |
| Settled | Move cost posted once (professional_fees debit / cash credit) when a briefed move has distance; move stress notice raised | `registry-livestock-bees-actions.ts#manageBeesPlace` | source-verified |
| Durable | All placement/water/hazard fields live on `state.apiary[]` and pass `assertApiaryDepth` / `assertLivestock` invariants | `invariants-livestock.ts` | source-verified |

## Trace

- Worst siting path: `place`/`reposition` writes seam `siteKind`; monthly/daily tick calls `assessHiveSiting`, applies colony health debit, raises `HIVE_STOCK_HAZARD`/`HIVE_WATER_HAZARD` notice and persists `sitingHazardFactor` (which later scales nectar and value).
- Drift: tick computes `beeDriftExposureFactor` from weather wind and the spray order field; only with `activeSprayOrder` + exposure > 0 + uncoordinated + the 0.1 roll does it apply the 5-point health loss (once per colony-day via `lastDriftExposureOrdinal`).
- Water: tick calls `consumeColonyWater`, persists the new `waterL`; `manage_bees action=water` refills up to `COLONY_WATER_DEFAULT_L * 75` L at `WATER_HAUL_CENTS_PER_L` (2¢/L), once-keyed per day.
- Observability before establishing: `assess_hive_siting` is callable with no colonies and publishes hazard/drift + nearest neighbour, so the agent can evaluate a site before acquiring hives.

## Findings

- **F-01 (High, cross-stage):** siting chores (`place`, `reposition`) are direct-charge and do not bind a qualified worker (see stage 7).
- `sitingHazard` and `driftExposure` are persisted and consequential (nectar, health, value), not cosmetic.
- Note: `driftExposureForPlacement` (readout helper) and the live `beeDriftExposureFactor` (tick roll) are distinct: the readout uses nearest-neighbour proximity; the tick uses wind geometry against the spray field. Both read persisted state, but the two numbers can differ for the same colony — an observability nuance, not a defect.
