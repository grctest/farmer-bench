# Gate 6 — Observable and actionable

**Verdict: Partial** (source-verified; no runtime probe). The main hybrid-risk alerts exist with valid `enablingTool`s, but two observation gaps remain: the crop guide omits the inherited corn handling profile, and the thin-stand replant alert cannot fire for `corn_early`.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

## Observation surfaces (source-verified)

| Observation | Discloses | enablingTool | Exact symbol |
|---|---|---|---|
| Crusting / replant | crust loss, emergence, replant recommendation | `get_replant_advice` / `plant_field` | `observe-alerts.ts` crusting alert |
| Population gap | emerged plants vs target | `get_replant_advice` | `observe-alerts.ts` |
| Frost injury | frost damage pct, microclimate | `get_field_microclimate` | `observe-alerts.ts` |
| Flowering heat | hot days | `get_field_status` | `observe-alerts.ts` |
| Standing shatter | days past maturity, shatter pct | `harvest_field` | `observe-alerts.ts` |
| Infection pressure | leaf-wetness hours, infection pressure | `get_spray_stop_status` | `observe-alerts.ts` |
| Spray window | stage window / label | `spray_field` | `observe-alerts.ts#cropSprayWindowAlert` |
| Wet bin | `WET_HOLDING_LIMIT` notice; `SILO_HEATING` notice | `manage_storage` | `market-system.ts` Night |
| Drydown / harvest moisture | drydown forecast / standing shatter | `get_field_status` / `harvest_field` | `observe.ts`, `registry-work-order-harvest.ts` |

## Gaps

1. **F-3 (Medium) — `get_crop_guide` null handling profile.** `src/farmbench/tools/registry/observability.ts` locates the profile with `profile.crop_id === catalogCrop.id`; there is no `corn_early` row in `grain-handling.json`, so `handlingProfile` is `null`, `safeStorageMoisturePct` falls back to `ZONE_SAFE_MOISTURE_PCT = 15.5`, and `testWeight` is `null`. The storage/drying/settlement paths use the inherited corn profile (safe storage 13–15%, test weight 56 lb/bu), so the observation disagrees with the engine truth.
2. **F-1 (High) — thin-stand replant alert cannot fire.** `crop-zones.ts#cropWeatherStress` computes `replantRecommended` only when `hasReplantTriggerForCrop(stand.cropId)`; `REPLANT_TRIGGERS` has no `corn_early`, so a crusted/thinned hybrid never gets `replantRecommended: true` and `get_replant_advice` returns `cropId: null`, `replantRecommended: false`.
3. Minor: `get_replant_advice` reports `targetPlantsPerAcre: null` for `corn_early` when the stand did not persist a target (`persistedTarget ?? supported ? ... : null`).

## Compensating strengths

- `get_field_status` publishes `harvestWindowRunDays`, `yearOffset`, `yieldCeiling`, `storageSensitive`, and `flags` for `corn_early`.
- `get_crop_guide` publishes `yieldCeiling` (195), `flags`, `storageSensitive: true`, `specialtyCrop: false`, `maxDryingAirTempC`, `finalPlantingDay` (155 provisional).
- Night notices for wet holding and silo heating use the aliased storage profile and therefore are correct.
- `get_crop_guide` and `get_field_status` for `corn_early` quote the calibrated window through `finalPlantingDayForCrop`, never the full-season `corn` final date.

## Verdict

Observable and actionable: **Partial**. Alerts and tools exist for the main channels; the crop-guide profile fallback and the thin-stand replant alert are the two actionable gaps.
