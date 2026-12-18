# Stage 2 - Apiary siting and housing: best and worst

**Verdict: partial.** Drift probability/loss, hive-move stress, water stress and stock/water/sprayer siting hazards are real and persisted, and near-bloom placement is a real 1.15x multiplier. But an agent cannot see siting risk before establishing a hive (HB-14), and hives have no predator interaction at all (HB-10).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Capacity | `apiary.json` `max_colonies:30`; `registry-livestock-bees.ts:285-291`; `registry-livestock-bees-actions.ts:1048-1054` | source-verified | enforced on establish and split |
| Hive value / starting condition | `apiary.json` `hive_value_cents:25000`, `starting_population:20000`, `starting_health_pct:80`, `starting_mite_level:0.1` | committed-artifact | present |
| Drift probability | `apiary.json` `spray_drift_exposure_probability:0.1`; applied in `src/farmbench/engine/bees.ts#createApiarySystem` (roll at `bees.ts:1212-1229`) | source-verified | applied only when a spray order is active, geometry exposes the hive, not coordinated, once per colony-day |
| Drift health loss | `apiary.json` `spray_drift_health_loss_points:5`; `bees.ts:1231`, `:1345-1350` | source-verified | health -5 persisted |
| Drift geometry | `src/farmbench/engine/bees.ts#beeDriftExposureFactor`, `BEE_DRIFT_STANDOFF_M` (yard 1200 m, near_bloom 450, spray_adjacent 90) | source-verified | seeded bearing jitter + `driftDepositionFactor` |
| Hive-move stress | `src/farmbench/engine/bees.ts#hiveMoveStress`, `UNPLANNED_HIVE_MOVE_HEALTH_LOSS:3`, `DAYLIGHT_NIGHT_MOVE_HEALTH_LOSS:1` | source-verified | -3 unplanned; -1 planned night move worked in daylight |
| Move stress callers | `registry-livestock-bees-actions.ts:142-146` (`place`), `:1296-1300` (`reposition`) | source-verified | applied to colony health before the OK result |
| Water need | `src/farmbench/engine/bees.ts#consumeColonyWater` (`COLONY_WATER_L_PER_TICK:1`, default reserve 4 L, stress nectar 0.5 and health -0.5) | source-verified | called daily at `bees.ts:1290` |
| Siting assessment | `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (stock_route 1.5 health/day + herd 1; water_point 1.5 + 0.6; spray_adjacent 0.375/day, hazard 0.15·proximity) | source-verified | health debit applied per tick at `bees.ts:1352-1392`, `HIVE_STOCK_HAZARD`/`HIVE_WATER_HAZARD` notices |
| Near-bloom factor | `apiary.json` `near_bloom_placement_factor:1.15`; `src/farmbench/engine/bees.ts#apiaryPlacementFactor`; used by `manageBeesPlace`/`manageBeesReposition` | source-verified | placementFactor = 1.15 × geography |
| Geography basis | `apiary-quality.ts#apiaryGeographyFromLandscape`, `#geographyForageFactor`; caller labels echoed in `ignoredArgs` | source-verified | derived from seam field/stand/water flags |
| Bloom state | `src/farmbench/engine/bees.ts#apiaryBloomActive` over `APIARY_BLOOM_CALENDAR`; field bloom via `bloomBonusForField` | source-verified | calendar + persisted stand stage |
| Pre-establishment preview | none - `get_apiary_quality` returns `colonies: []` while `state.apiary` is empty (`foundation.ts:1144-1156`) | source-verified | absent (HB-14) |
| Predator interaction | `src/farmbench/engine/predation.ts#predationRisk` / `advancePredationNight` - herd-only | source-verified | no apiary seam (HB-10) |

## Complete trace (best vs worst siting)

- **Tool/schema.** `manage_bees action=place` (one-time; `placementConfigured` refuses a second place) and `action=reposition` (repeatable) take `site` in `yard|near_bloom|spray_adjacent`, plus briefing fields `fieldId`, `siteKind`, `standPlanId`, `standId`, `waterCheckPassed`.
- **Handler.** `manageBeesPlace` (`registry-livestock-bees-actions.ts:91-293`) and `manageBeesReposition` (`:1220-1388`). Both call `beeChoreBlocked` first (worker availability only), validate the site, parse the briefing, and enforce `requireStandPlan` only for colonies reserved by an accepted pollination contract.
- **Engine mutation.** `placement`, `placementFactor`, `placementConfigured`, `geographyBasis`, and a health debit from `hiveMoveStress`. `reposition` also charges a move cost and consumes the move plan. `place` charges only when a plan carries distance.
- **Scheduler/Night caller.** The daily apiary tick (`bees.ts#createApiarySystem`, in `CANONICAL_SYSTEM_ORDER` after `livestock`) applies drift, siting hazard, water draw and bloom-gated nectar against the persisted placement.
- **Persisted state/invariants.** `placement` is a closed set, `placementFactor` bounded 0..2, `geographyBasis` bounded and source-tagged (`invariants-livestock.ts:585-708`).
- **Observation.** Apiary rows publish `placement`, `sitingHazardFactor`, `driftExposureFactor`, `waterL`/`waterStressed` with `enablingTool:'manage_bees action=water'`, and `driftGeometry` from `driftExposureForPlacement` (`observe-views.ts:4356-4371`; `get_apiary_quality` at `foundation.ts:888-898`).
- **Ledger/NAV.** `place`/`reposition` post move costs to `professional_fees`/`cash`; colony value is marked with `(1 - sitingHazard)` in the Night value formula (`bees.ts:1550-1557`) and scored through the apiary NAV bucket.

## Stage findings

- **HB-14 (Medium):** no siting preview before establishment - the agent must first spend 25,000¢ to see drift/water/hazard reads.
- **HB-10 (Low):** predators never touch hives; bears/skunks are unmodelled even though `predationRisk` exists for herds.
