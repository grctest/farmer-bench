# Gate 6 — Observable and actionable — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; `realism_v1` for storage. Evidence: **source-verified**; no runtime probe.

**Verdict: Partial (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (read-only orientation, order 0), `get_field_status` (order 1.5, `phase:'*'`), `get_storage_status` (`observability.ts:247`), `get_replant_advice` (order 1.95), `get_action_capacity` (`scheduler.ts:194`). |
| Registration and availability predicate | `TOOL_REGISTRY`, `isToolAvailableInPhase`; observation tools are `phase:'*'`/read-only. |
| Handler | `buildObservation` (`observe.ts`), `fieldDecisionProjection` (`observe-alerts.ts`), `environmentalReadinessAlerts`, `storageAerationAlerts`, `grainStorageRiskReadout` (`drying.ts`), `preSaleStorageRiskView`. |
| Engine mutation | Read-only (no state mutation in observation tools; `get_replant_advice` returns derived projections). |
| Scheduler/Night caller | `runTick` → alerts built from post-tick state; `market-system.ts` writes `SILO_HEATING` notice after the loss. |
| Persisted state | Read from `field.cropStand`, `field.soil`, `field.fieldHistory`, `inventory` lot `moisturePct`/`wetHoldingHours`/`storageQuality`, `state.clock`. |
| Observation/alert | Existing: `crop:canola_crust` (enablingTool `plant_field`, deadline `canolaCrustAlertDeadlineRunDay()`), `crop:shatter` (enablingTool `harvest_field`), `crop:replant`/`crop:crust`/`crop:population_gap` (`get_replant_advice`), `crop:flowering_heat` (`get_field_status`), `crop:water_stress` (irrigation remedy if `hasIrrigationSystem`), `crop:frost` (`get_field_microclimate`), `crop:infection` (`get_spray_stop_status`), `storage:aeration:<lot>` (`manage_storage`), `field.pollinationPlan` (`manage_bees` when hives short). Missing before loss: a **silo-heating alert** (F3). |
| Recovery action | Every listed alert resolves its `enablingTool` to a registered tool (`plant_field`, `harvest_field`, `get_replant_advice`, `get_field_status`, `manage_storage`, `manage_bees`, `spray_field`, `get_spray_stop_status`). |
| Buyer/disposal gate | Read-only projections; no buyer gate in observation. |
| Ledger/NAV settlement | No posting from observation; `storage:aeration` advises a later `manage_storage` charge. |
| Exact source symbols | `CANOLA_CRUST_ALERT_LOSS_PCT=10`, `canolaCrustAlertDeadlineRunDay`, `crop:canola_crust`, `crop:shatter`, `crop:flowering_heat`, `crop:water_stress`, `field.pollinationPlan`, `storageAerationAlerts`, `siloHeatingRiskLots` (declared, no production caller), `SILO_HEATING` notice in `market-system.ts`. |
| Evidence class | source-verified. |

## Alert timeline (source-verified)

- **Crust/frost before loss**: `crop:canola_crust` fires when `crustLossPct ≥ 10`, soil temperature below `PLANTING_SLOPES.canola.minSoilTempC` (5 C), and `clock.day <= canolaCrustAlertDeadlineRunDay()` (final planting day DOY 140 → run day 81); it names the 0.65 stand baseline (393,250 target), 270,000 replant floor, and `enablingTool: 'plant_field'` with a deadline. `crop:frost` fires once `stand.frostDamagePct ≥ 0.2` with `get_field_microclimate`.
- **Drought**: `crop:water_stress` fires when `stand.waterStressKyStage` is set, carries `etDeficitFactor`, `waterStressKyDiagnostics`, and the remediation (`hasIrrigationSystem` decides irrigation vs. harvest timing variety).
- **Pollination opportunity**: `field.pollinationPlan` is emitted pre-flowering (`!flowering && pollinationSensitivity>0`) with `requiredHivesPerAcre` (0.5), `hivesShort`, `predictedFloweringDay`, and `enablingTool: hivesShort ? 'manage_bees' : 'spray_field'`.
- **Pod shatter**: `crop:shatter` fires when `canolaShatterPct ≥ 5` (severity `high` at ≥15), names the %, and points to `harvest_field`.
- **Self-heating bin**: **no alert before the loss** — `observe-alerts.ts` has no call to `siloHeatingRiskLots` (the only references are the declaration and the event proposal); `market-system.ts` writes the `SILO_HEATING` notice *after* applying `heatingLossBu`. `get_storage_status` exposes `siloHeatingRisk` via `grainStorageRiskReadout`/`preSaleStorageRiskView`, but the agent is not proactively alerted. This is F3.

## Actionability issues

- F4: `fieldDecisionProjection` (`observe-alerts.ts`, around lines 4009–4028) emits `nutrientAdvice.credits` with `residueLbPerAcre` and `legumeLbPerAcre` even when `stand.cropId === 'canola'`; after a legume field this reads 60 lb/ac (alfalfa) or 40 lb/ac (soybean), though the credit does not apply to canola. The block is `basis:'advisory-projection'`, `settlementInput:false`, but it is materially misleading to the agent.
- F5: `plantingWindowDeadlines` calls `plantingWindowsForCrop(cropId)` without a catalog crop, so the canola deadline view uses the single slope optimum (run day 39) and starts late tiers at run day 40 instead of the catalog Apr 1–15 optimum (run days 32–46). The crop guide path (`registry-work-order-planting.ts:1820`) does pass the catalog crop and shows the correct Apr 1–15 optimum.

## Regression pair

- **Positive:** after leaving canola to shatter, `get_field_status` / alert list contains `crop:shatter:<fieldId>` before harvest, and `enablingTool` resolves to `harvest_field`.
- **Negative:** store a 16% canola lot at warm holding >12 h → currently only the post-loss `SILO_HEATING` notice appears; after the F3 fix, a pre-loss alert with `enablingTool: 'manage_storage'` must appear.
