# 106 Stage 2 — Placement

**Stage verdict: PARTIAL (annual fields) / DEAD for blocks.** Placement
factor is state-derived and honestly attributed by seam field, but the
consumers that matter for an orchard (flowering tick, harvest, contract
delivery) all require an annual `CropStand`.

## Evidence matrix

| Gate | Evidence (source-verified) | Exact symbol |
|---|---|---|
| Exposed | `manage_bees action=place` on the single Phase `M/A/E` entry; `site ∈ {yard, near_bloom, spray_adjacent}` enforced in handler. | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `manageBeesPlace` in `registry-livestock-bees-actions.ts` |
| Reachable | Paid pollination placement requires a briefed seam: `requireStandPlan` blocks reserved colonies without `standPlanId` (`STAND_PLAN_REQUIRED`, enabling `manage_bees`). Placement is one-time (`placementConfigured` → `VALIDATION_ERROR`). | `manageBeesPlace`; `requireStandPlan`/`parseHiveBriefing` in `registry-apiary-upkeep.ts` |
| Executed | Handler computes `placementFactor = apiaryPlacementFactor(site, catalog near_bloom factor) × geographyForageFactor` (≤1.15-class band, invariant-bounded 0–2), applies hive-move stress unless planned/night, charges move cost from ledger when a plan names distance, upserts `apiarySeams[{colonyId, fieldId}]`. Caller geography keys (`distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak`) are echoed in `ignoredArgs`. | `manageBeesPlace`; `driftExposureForPlacement` in `apiary-quality.ts` (observation/foundation readers) |
| Effective | `rentedHivesForField(state, fieldId, year, day)` sums `healthPct/100 × placementFactor` only for colonies that are (a) in an `accepted` contract with day in `[startDay,endDay]`, (b) seamed to that field, (c) alive. A caller hive count cannot inflate it — the set comes from persisted contract colonyIds, not args. | `src/farmbench/engine/bees.ts#rentedHivesForField`, `#activePollinationContractColonyIds`, `#pollinationSensitivity` |
| Effective (gap) | Callers of `rentedHivesForField`: agronomy flowering tick and harvest completion add it to on-farm hives — both gated on `field.cropStand.stage === 'flowering'` / a harvestable stand. A pure block field returns the number arithmetically but no block consumer reads it (Stage 3/5). Observation readers (`get_field_status` pollination view, alerts) likewise require a stand. | `agronomy.ts` flowering tick; `crop-completion-harvest.ts` harvest pollination; `observe-alerts.ts`, `tools/registry/observability.ts` |
| Observable | `place` returns `placementFactor`, `geographyFactor`, `geographyBasis`, ignored args, stress/move cost; `manage_bees inspect` projects siting/forage/bloom per colony. No block-field hive-deficit view exists. | `manageBeesPlace`; `apiaryObservationProjection` in `apiary-quality.ts` |
| Settled/durable | Move cost posts balanced ledger entries and refreshes `cashCents` from the ledger; `placementFactor` range is invariant-checked (0–2). No cash posts for placement itself (direct-charge chore counting, cap 8/phase with overtime once-key). | `registry-livestock-bees.ts#withApiaryChoreCount`; `invariants-livestock.ts` |
| Repeatable/economical | Reposition exists but placement is one-time; correction path is `reposition`. No economy claim: placement changes hourly forage credit only through the consumers above. | `manageBeesReposition` |

## Trace

`manage_bees place` → `manageBeesPlace` → persisted `ApiaryState.placement*`
+ `apiarySeams` → Night `createApiarySystem` (forage/health) and
`rentedHivesForField` readers (agronomy/harvest, stand-gated) → observation
projection → invariants. Drift exposure (`driftExposureForPlacement`) is an
observation/foundation reader, not a placement writer — verified by grep:
its only non-test callers are `observe-views.ts` and `tools/registry/foundation.ts`.
