# 4. Damage and replant

**Scope:** `get_replant_advice` (`*`) and field observations for crusting emergence loss, frost
kill, population triggers and season feasibility; `plant_field` with `replant:true` (or zone
terminate/replant). Verify damage is persisted by agronomy/Night, recommendations match the live
stand, and failed replant attempts are non-destructive.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| Crusting loss curve | `crustingEmergenceLossFraction` (25 mm/48 h, loam/clay_loam, 20–35%) | source-verified | Pass — live in `crop-zones.ts#cropWeatherStress` and `get_replant_advice` |
| Population replant trigger | `replantTriggered` + `REPLANT_TRIGGERS` | source-verified | Pass — uses persisted emerged population + Jan-converted planting day |
| Season feasibility | `replantFeasibleForDay` → `remainingSeasonGddForDay` | source-verified | Pass |
| Damage persisted by agronomy | `cropWeatherStress` → `CropStandTelemetry` → `advanceFieldCrop` (`crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `crustRain48hMm`) | source-verified | Pass |
| Frost kill persisted | `evaluateCropKillGates` → `stage:'failed'`, `deathCause:'frost'`, `cumulativeQuality ≤ 0.02` | source-verified | Pass |
| `get_replant_advice` reads persisted stand, not caller | reads `stand.plantingDay` / `stand.crustRain48hMm`; echoes caller `plantingDay` (V28-02 fixed) | source-verified | Pass |
| `get_replant_advice` recomputes trigger without stale state | live `trigger && feasible` fallback when stand lacks persisted recommendation | source-verified | Pass |
| Caller `crop` override | `cropArg = stringArgAny(input,'crop','cropId','crop_id') || stand?.cropId` | source-verified | **Fail (Low, F28-A)** — override changes reported `cropId`/`targetPlantsPerAcre` and can change `trigger` on an uncomputed stand |
| Replant attempt non-destructive | healthy stand → `FIELD_OCCUPIED`; failed stand without `replant` → `REPLANT_REQUIRED` + economics, state unchanged | source-verified | Pass |
| Replant order booking | `replant:true` stored only for a failed/recommended stand; zoned path refuses active zone with `ZONE_OCCUPIED` | source-verified | Pass |
| Zoned replant path | `replantZone` refuses non-replantable zone / `NO_REPLANT_WINDOW` | source-verified | Pass |
| Alerts drive the loop | `crop:replant:*`, crust, thin-stand and canola crust alerts with `enablingTool: 'get_replant_advice'` | source-verified | Pass |

## Complete trace

- **Tools:** `get_replant_advice` (order 1.95, observe, `*`, read-only, closed generated schema
  `field_id`/`crop_id`/`planting_day`) and `plant_field` (`*`).
- **Handler (`get_replant_advice`):**
  ```
  fieldId → readField
  cropArg = caller crop/cropId/crop_id || stand.cropId   ← F28-A
  plantingDay = stand.plantingDay (run day)
  trigger = replantTriggered(cropId, stand.emergedPlantsPerAcre, janDayOfYearFromRunDay(plantingDay))
  crustLoss = crustingEmergenceLossFraction(stand.crustRain48hMm ?? 0, field.soil.texture)
  feasible = replantFeasibleForDay(state.clock.day, stand.gddTarget)
  replantRecommended = stand.replantRecommended ?? (trigger && feasible)
  ```
- **Agronomy/Night mutation:** `crop-zones.ts#cropWeatherStress` computes
  `crustRain48hMm`, `crustLossFraction`, `emergedPlants` (thins prior emerged population) and
  `replantRecommended`; `agronomy.ts` applies the resulting `CropStandTelemetry` to the persisted
  stand and folds `crustEmergenceFactor` into `physicalQuality` (thus `dailyQuality`).
- **Frost kill:** `evaluateCropKillGates` (frost gate) sets stage `failed` and `deathCause: 'frost'`;
  `get_field_status` exposes `frostDamagePct` and `hailReplantRecommended`; `get_replant_advice`
  exposes `hailReplantRecommended`.
- **Replant execution:** `createPlantingWorkOrder` computes `failedStand = stage==='failed' || replantRecommended`;
  requires `replant` to proceed; returns `REPLANT_REQUIRED` with `replantEconomics` otherwise.
  Zoned: `planPlantFanout`/`validateZonePlant` refuse occupied zones (`ZONE_OCCUPIED`); completion uses
  `replantZone`, which clears the stand and re-plants, throwing `NO_REPLANT_WINDOW` when remaining GDD
  cannot finish the crop.
- **Persistence/invariants:** telemetry fields persist on `cropStand`; `assertStateInvariants` enforces
  finite stand bounds; prepared `stand.plantingDay` is reused for the Jan conversion.
- **Observation/alerts:** `buildObservation` emits `crop:replant`, crust-loss and thin-stand alerts
  with `enablingTool: get_replant_advice`; canola crust alert carries
  `deadlineDay: canolaCrustAlertDeadlineRunDay()`.
- **Ledger/NAV:** replant pays a second seed expense and re-sets yield potential; the failed/abandoned
  stand carries `cumulativeQuality ≤ 0.02` into NAV.

## Findings

- **F28-A (Low):** caller `crop_id`/`cropId` overrides the persisted stand crop for the trigger
  table (`get_replant_advice`), yielding a misleading reported `cropId`/`targetPlantsPerAcre` and a
  possible wrong `trigger` before the stand has a persisted `replantRecommended`.

## Stage verdict

**Functional in source**, with **F28-A** open and **V28-02** re-confirmed fixed.

## Implementation note (2026-12-31)

F28-A is fixed; `get_replant_advice` no longer lets a caller crop override the persisted stand crop, and caller planting-day overrides are echoed in `ignoredArgs`. See `findings-and-fixes.md#implementation-status-2026-12-31`.
