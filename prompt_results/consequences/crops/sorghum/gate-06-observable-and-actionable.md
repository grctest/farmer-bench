# Gate 6 — Observable and actionable

**Verdict:** Partially functional (source-verified). Frost, late-window, standing
shatter, drought (whole-field) and damp-bin alerts are present and point at a resolving
tool. Two gaps: zoned sorghum fields never carry `waterStressKyStage`/`etDeficitFactor`
so the drought alert cannot fire on the default path (F-01), and sorghum has no disease
pressure/alert (F-04).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `get_field_status` (`observability.ts:504`), `get_crop_guide` (`:1824`), `get_upcoming_obligations` (`work-order-planning.ts:313`), `get_inventory`, `get_soil_report` (`observe.ts:976`), `buildObservation` (`observe.ts:5509`) |
| Registration / availability | `TOOL_REGISTRY`; read tools phase `*` |
| Handler | `buildObservation`; `environmentalReadinessAlerts`; `storageAerationAlerts` |
| Engine mutation | Read-only over persisted stand/lot state; alert generation in `observe-alerts.ts` |
| Scheduler / Night caller | Observation built each tick; notices pushed on state transitions (`WET_HOLDING_LIMIT`, `SILO_HEATING`) |
| Persisted state | `cropStand.waterStressKyStage`, `etDeficitFactor`, `frostDamagePct`, `shatterPct`, `floweringHotDays`; lot `moisturePct`, `grade`, `wetHoldingHours`, `storageQuality` |
| Observation / alert | `crop:water_stress` (`etDeficitFactor < 0.85`, enablingTool `get_soil_report`); `crop:frost` (frostDamagePct ≥ 20 %, enablingTool `get_field_microclimate`); `crop:standing_shatter` (≥ 5 %, enablingTool `harvest_field`); `crop:lodging` (get_field_status); `WET_HOLDING_LIMIT` / `SILO_HEATING` (enablingTool `manage_storage`); `storage:aeration:<lot>` (`manage_storage`); planting deadline alerts (`get_upcoming_obligations`) |
| Recovery action | each `enablingTool` is a registered action node: `harvest_field`, `manage_storage`, `get_soil_report`, `spray_field`, `plant_field` |
| Buyer/disposal gate | `get_inventory` exposes grade/moisture; `sell_spot` refusal surfaces `enablingTool: manage_storage` on `ELEVATOR_REJECTED` |
| Ledger/NAV | Alert data is advisory; no ledger posting |
| Symbols | `waterStressKyDiagnostics` (`agronomy.ts:212`), `advisoryLossFactorLabel` (`timing-curves.ts`), `validateRegisteredToolReference` (`observe-alerts.ts`), `frostEscapeProjectionFor` (`phenology.ts:131`) |
| Evidence class | source-verified; no runtime probe |

## Earliest actionable alert by failure

| Failure | Earliest disclosure | Enabling tool |
|---|---|---|
| Late planting window | `get_upcoming_obligations` / `plantingWindowDeadlines`; `outsideCatalogWindowWarning` at order creation; `get_crop_guide` window | `plant_field` / `get_upcoming_obligations` |
| Frost tail | `frostEscapeProjectionFor` (`get_field_status`), forecast frost gate at `plant_field` (`FROST_RISK`), `crop:frost` after injury | `get_field_microclimate` / `plant_field` |
| Drought (whole-field) | `crop:water_stress` at `etDeficitFactor < 0.85`; `get_field_status.waterStressKy` shows Ky 0.65 | `get_soil_report` / `irrigate_field` |
| Drought (zoned, default) | **no alert** — zone stand lacks telemetry (F-01) | n/a |
| Heat > 38 °C | `get_field_status` `floweringHotDays`; no dedicated alert; `get_crop_guide` | `spray_field` (not a heat fix) |
| Wet harvest / drydown | `get_field_status` `drydown` series and `harvestExplain` moisture; wet clock notice | `manage_storage dry_batch` / `aerate` |
| Damp bin | `WET_HOLDING_LIMIT`, `SILO_HEATING`, `storage:aeration:<lot>`; `get_inventory` `siloHeatingRisk` | `manage_storage` |
| Disease | **no alert** — no sorghum disease profile (F-04) | n/a |

## Caveats

- `frostEscapeProjectionFor` now reports `frostRisk:true` for a Jul 5 planting (margin
  −4), so the July 5 frost-tail disclosure is actionable. It still uses a fixed 12 GDD/day
  rate and a fixed Oct 17 frost day, so near-margin June plantings can be misclassified
  (F-07).
- The `crop:water_stress` alert only iterates field-level `cropStand`; zone-only fields do
  not emit it.
