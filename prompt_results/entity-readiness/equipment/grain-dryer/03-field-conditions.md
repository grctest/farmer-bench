# Stage 3: Best and worst conditions

**Stage verdict: Partially functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `estimateStorage`/`aerate` actions on `manage_storage` publish moisture, temperature, humidity and equilibrium. |
| Reachable | PASS | All helpers derive from catalog profiles and lot/weather state; no hidden caller-forged values needed. |
| Executed | PASS | `market-system` Night pass advances wet clocks and prep/spoilage; `storage.ts#aerate` applies equilibrium. |
| Effective | PASS | Wet hours advance, spoilage multiplies by bin prep, equilibrium lowers realized moisture and mould risk. |
| Observable and recoverable | PARTIAL | `WET_HOLDING_LIMIT`/`ELEVATOR_REJECTED` notices map to `manage_storage`; no dedicated incoming-moisture/ambient/next-batch observation (GD-OBSERVE). |
| Settled and durable | PASS | Night notices and lot state persist; `assertStateInvariants` runs at tick/invoke boundaries. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; winter/cold path dead for the dryer (stage 8). |

## Complete trace

- **Public tool/action + schema.** `manage_storage` actions `estimate`/`estimate_storage`, `dry_batch`, `aerate` (`storage.ts#2355-2404`); schema admits `moisturePct`, `temperatureC`, `relativeHumidityPct`, `bushels`, `cropId`, `airflowHours`, `exchangeRatePerHour`, `structureId` (`input-schema-fallbacks.json#manage_storage`). `get_storage_status` (`observability.ts#232-284`) publishes aeration equilibrium and grain temperature, labelling a provisional warm-grain temp (`PROVISIONAL_WARM_GRAIN_TEMP_C = 25`) as an assumption.
- **Registration / availability.** `manage_storage` order 25, phase M/A/E; no phase lock prevents an estimate or batch during harvest phases.
- **Handler / engine mutation.** `estimateStorage` (#2101-2250) calls `estimateDrying` (#2209-2214) and publishes catalog fuel band (#2215-2229). `aerateStorage` calls `aerationEquilibriumMoisturePct` (`drying.ts#1191-1206`: `4 + RH*0.18 + (20 - T)*0.02`, clamped 4–35) plus `aeratedMoisturePct` (#1209-1227); drying.ts#2184-2190 also consumes it at Night.
- **Worst-condition clocks.** `market-system.ts#526-547` computes each phase window's hours and calls `storage-logistics.ts#796-846#advanceWetHoldingClocks`, emitting `WET_HOLDING_LIMIT` notices when a lot crosses its limit. `#622-632` applies `binPrepSpoilageMultiplier` (`storage-logistics.ts#674-704`) and `failedStorageSpoilageFactor`; prep freshness is year-scoped (`binPrepStampMatchesYear`, #660-666).
- **Health risk.** `drying.ts#mycotoxinRiskIndex` (1330-1374) = `wetness × warmth × hours × profile coefficient`, with catalog `safe_storage_moisture_pct`/test-weight modulation and DON composition via `donAdjustedMycotoxinRisk`; `effectiveGradeForLot` (#1464-1472) grades `sample` at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (#1238), with co-storage uplift (#1518-1532). `lat.md/crop-operations.md#35` confirms the coefficient 0.02 and threshold 50 are published.
- **Weather dependence.** `aerationEquilibriumMoisturePct` consumes real air temperature/humidity from the caller or `resolveAerationHumidity` (caller → generated weather RH → neutral); `mycotoxinRiskIndex` consumes grain temperature from `lotBinTemperatureC` (`food-safety.ts#330`). Ambient humidity therefore changes drying difficulty at the estimate level.
- **Observation / alert.** `observe-alerts.ts#4438-4445` maps `ELEVATOR_REJECTED`, `WET_HOLDING_LIMIT`, `SILO_HEATING` to `manage_storage`. `buildObservation` has no dedicated wet-lot/dryer projection (GD-OBSERVE).
- **Ledger/NAV.** Prep/bait costs post through their own tools; Night shrink posts `storage`/cash in `market-system` (#1403+, #1277+). No dryer-specific NAV (GD-06).
- **Evidence class:** source-verified; constants are committed-artifact.

## Entity-specific checks

- `estimateDrying` consumes real weather/lot state? **Yes** (moisture, target, catalog rate; weather via aeration/humidity helpers).
- Delay punished? **Yes** (`advanceWetHoldingClocks` + `WET_HOLDING_LIMIT` notice).
- Equilibrium/heat/mould consume state? **Yes** when the controller/dryer path is reachable; controller is dead without an asset (GD-CTRL).
- Observation publishes next enabling batch tool before spoilage? **Partial** — generic notices only.

## Findings

- **GD-OBSERVE — Medium** — missing dedicated wet-lot/dryer observation and enabling alerts.
- **GD-06 / GD-CTRL — High** — the physical dryer/controller that would act on these conditions is unreachable.

Back to the [pack index](../README.md).
