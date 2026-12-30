# Gate 6 — Observable and actionable

Verdict: **Partially functional.** Standing shatter, frost damage, water stress,
replant, population-gap, aeration and wet-holding/silo-heating alerts exist and
resolve to real enabling tools. Three named signals are missing for oats:
frozen-seedbed (only canola has one), wet-harvest forecast, and a
harvest-window deadline alert (F5).

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.
Evidence `source-verified`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_crop_guide`, `get_replant_advice`, `get_soil_report`, `get_storage_status`, `get_field_microclimate`, `get_upcoming_obligations`; `buildObservation` merges them. |
| Registration and availability predicate | `TOOL_REGISTRY` read-only tools, phase `*`. |
| Handler | `observability` registry; `buildObservation` (`engine/observe.ts`) → `observe-alerts.ts` / `observe-views.ts`. |
| Engine mutation | None (read-only), except `get_replant_advice` reads `replantEconomics`; alerts read persisted state. |
| Scheduler / Night caller | `runTick` re-builds observation each phase; `finalizeAlert`. |
| Persisted state read | `cropStand`, `field.fieldHistory`, `inventory` lots, `state.clock`, `state.weather` (`dailyWeatherForDay`). |
| Observation / alert | `crop:replant`, `crop:crust`, `crop:population_gap`, `crop:frost`, `crop:water_stress` (with `waterStressKyDiagnostics`), `crop:lodging`, `crop:standing_shatter` (≥5%), `storage:aeration`, `WET_HOLDING_LIMIT`, `get_storage_status` risk readout (`mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`). |
| Recovery action referenced | Each alert carries `enablingTool`: `get_replant_advice`, `get_field_microclimate`, `get_soil_report`, `harvest_field`, `manage_storage`, `plant_field`. |
| Buyer / disposal gate | `effectiveGradeForLot` / `settledLotPriceCents` (gate 8). |
| Ledger / NAV settlement | None. |
| Exact source symbol | `observe.ts#buildObservation`; `observe-alerts.ts` (`crop:frost`, `crop:water_stress`, `crop:standing_shatter`, `storageAerationAlerts`, `WET_HOLDING_LIMIT`); `drying.ts#grainStorageRiskReadout`; `work-order-planning.ts#plantingWindowDeadlines`. |
| Evidence class | `source-verified`. |

## Alert inventory (oats-relevant)

| Signal | Present | Where / enabling tool |
|---|---|---|
| Frost damage on the stand | yes | `stand.frostDamagePct >= 0.2` → `crop:frost:<field>`, `get_field_microclimate` |
| Water stress / Ky | yes | `etDeficitFactor < 0.85` → `crop:water_stress:<field>`, `get_soil_report`, with `waterStressKyDiagnostics` |
| Replant / thin stand | yes | `replantRecommended`, `crustLossPct ≥ 10`, `emerged < 0.9 target` → `get_replant_advice` |
| Standing shatter | yes | `stand.shatterPct ≥ 5` → `crop:standing_shatter:<field>`, `harvest_field` |
| Lodging | yes | mature stand + wind/rain ≥ 30% → `crop:lodging:<field>`, `get_field_status` |
| Aeration opportunity | yes | `storageAerationAlerts` → `storage:aeration:<lot>`, `manage_storage` |
| Wet-holding limit | yes | `WET_HOLDING_LIMIT` notice on `advanceWetHoldingClocks` |
| Silo heating / mould | yes (readout) | `grainStorageRiskReadout` in `get_storage_status`; `siloHeatingRisk` / `mycotoxinRiskIndex` |
| Planting window deadline | yes | `plantingWindowDeadlines` (`finalPlantingRunDay = 61` for oats → Apr 30) with `enablingTool: plant_field`, `replantTool: get_replant_advice` |
| Frozen / cold seedbed alert | **no (oats)** | Only `crop:canola_crust` exists (F5) |
| Wet-harvest forecast | **no** | No pre-harvest moisture/rain alert for oats (F5) |
| Harvest-window deadline (Jul 5–25) | **no** | `outsideCatalogWindowWarning` at booking only; no `buildObservation` deadline (F5) |
| Disease / infection pressure | **no (oats)** | No pest profile (F3) |
| Unharvested carryover | **no (oats)** | Only pumpkin/dry_bean loop (F1) |

## Coverage caveats

- The `crop:water_stress` alert is only emitted after `etDeficitFactor < 0.85`;
  the Ky diagnostic data is attached so the consequence is explicit.
- The planting-window deadline only lists crops for fields with no stand and
  `field.fieldHistory`/zone `cropId` — it is best-effort, not a substitute for
  the missing harvest-window deadline.
