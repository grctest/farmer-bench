# 4. Settings and calibration

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Cure temp band is a setting read at Night | FAIL | No cure band exists; 13–16 °C is neither declared nor read. **RC-02** |
| Hold temp/humidity settings persisted and consumed | PASS | `store_root_crop` stores `holdingTempC`/`holdingRhPct` (`storage.ts:3306-3317`); `configure_root_store` updates them (`:3577-3600`); `advanceStoredCropQuality` reads them via `rootCellarConditionMultiplier` (`crop-quality.ts:1543`). |
| Ventilation is a persisted setting with consequence | PASS | `ventilationOn` persisted; `ventilationFactor = quality.ventilationOn === false ? 1.5 : 1` in Night (`crop-quality.ts:1572`). |
| Agent can see and correct a drifted setting | PASS | `get_storage_status` lot row publishes `holdingTempC`, `holdingRhPct`, `ventilationOn`; `configure_root_store` accepts corrections and returns `withinCatalogBand` + `ROOT_STORAGE_SETTING_OUT_OF_BAND` alert when out of band. |
| Drifted setting visibly changes decay | PASS | Night reads the persisted values; warm/dry/cold multipliers change real cwt loss. |
| Caller cannot submit a setting the state pretends was maintained | FAIL | The state records the caller's declared number as the "maintained" condition with no system simulation or energy/equipment check; omitting the reading leaves a neutral 7 °C/92 % default. **RC-01** |
| 7–14 day timer | PARTIAL | `rootholdingDays` collapses the 7–14 day band to 11 d (`crop-quality.ts:383-405`); no separate timer per band. **RC-04** |
| 10–30 day clamp timer | PARTIAL | `clampHoldDays` validated 10–30 and published; overrun alert at `clampDays > clampHoldDays` (`observe.ts:688`). Not a hard expiry (intended as overrun). |

## Complete trace

- Public tools: `store_root_crop` (initial readings), `configure_root_store` (correction), `manage_storage action=protect_clamp` (protection), `get_storage_status` (readback).
- Schema: no `inputSchema` on `store_root_crop`/`configure_root_store`; `exportToolSchemas` derives from fallback keys and admits `temperatureC`, `holdingTempC`, `relativeHumidityPct`, `humidityPct`, `ventilation_on`, `lot_id`, `clampCondition`, `clampHoldDays`.
- Night consumer: `crop-quality.ts#advanceStoredCropQuality` (`:1527-1580`) reads `quality.holdingTempC`, `holdingRhPct`, `ventilationOn`, `clampCondition`.
- Observation: `observe-views-slices.ts` lot rows; `observe.ts#rootLotQuality`; `ROOT_STORAGE_SETTING_OUT_OF_BAND` alert from `configure_root_store`.

## Findings

- **RC-01** (High) — settings are caller declarations, not simulated, and can be left neutral by omission.
- **RC-02** (High) — no cure settings/timer.
- **RC-04** (Medium) — band collapsed.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: hold settings wired; cure settings absent; source of truth is caller
