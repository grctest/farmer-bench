# Stage 7 — Growth and monitoring

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✗ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-09, ALF-12).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/crops.md#Crop development` is **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `createCropStand` seeds a perennial stand with 4 expected cuts and 4-year life | `engine/phenology.ts#createCropStand`; `crop-completion.ts:631-678` | source-verified | Executed |
| `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `photoperiodFactor`, `dailyQualityProduct` advance stand and fold stress into quality | `engine/phenology.ts` (symbols per `lat.md/crops.md:17`); `agronomy.ts:866-1011` | source-verified | Effective |
| Predicted flowering date computed from planting day/GDD and published on the stand | `engine/phenology.ts#predictedFloweringDayFor:13`; `observe-views.ts:1537-1539` | source-verified | Observable |
| `alfalfaEstablishmentFactor` (year 1) and `alfalfaStandAgeFactor` (-8%/yr, floor 0.65) reach production and grade | `crop-quality.ts#alfalfaEstablishmentFactor:278`, `#alfalfaStandAgeFactor:299`; `agronomy.ts:1323-1329` (`managementQuality`); `crop-quality.ts#harvestQualityOverlay:439-452` | source-verified | Effective |
| `get_field_status` publishes stage, soil/water, forecast, plant counts, flowering date, water stress | `tools/registry/observability.ts#getFieldStatus:182`; `observe-views.ts:1272-1360,1513-1558` | source-verified | Observable (partial) |
| **Stand age / planting year are not published; the agent cannot see the decay trajectory or floor** | `observe-views.ts#projectFieldBlocks:1286-1293` (only `crop.id`, `crop.stage`) | source-verified | **Observable ✗** (ALF-09) |
| **Stage ladder is the generic grain ladder (planted/emergence/vegetative/flowering/grain_fill/mature/failed); no bud/bloom/dormancy or per-cut stage identity** | `engine/phenology.ts#CropStage:35-43`, `stageForGdd`; `observability.ts#getCropGuide.bulletin.stages:825-832` | source-verified | **Effective ✗** (ALF-12) |
| **0.65 age floor unreachable: stand expires at day 365/night of year 4 when factor = 0.76** | `crop-completion.ts:1522-1529`; `agronomy.ts:734-739`; `crop-quality.ts#alfalfaStandAgeFactor:301` | source-verified (source-derived arithmetic) | **Repeatable ✗** (ALF-10) |

## Full trace

- **Public tool/action + schema.** `get_field_status`, `get_crop_guide`, `scout_fields`, `get_weather_forecast`, `get_replant_advice`; generated schemas carry `field_ids`, `cursor`, `limit`, `include_zones`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `availableToolsForState:498`; read-only observation tools have no state predicate.
- **Handler.** `getFieldStatus.invoke` → `projectFieldBlocks`; `get_crop_guide` → generic bulletin.
- **Engine mutation.** `agronomy.ts#createAgronomySystem` night pass calls stand advance and writes `managementQuality` including `alfalfaStandAgeFactor`; `crop-completion.ts#applyStandTick:1517-1552` persists stand fields.
- **Scheduler/Night caller.** `runTick` `scheduler → agronomy → ... → observation` (`tick.ts#CANONICAL_SYSTEM_ORDER:26-43`); `observation` rebuilds `buildObservation`.
- **Persisted state and invariants.** `CropStand.stage/gddAccrued/cumulativeQuality/plantingYear/valuation`; `assertStateInvariants` validates stand valuation (`state/invariants.ts:633-636`).
- **Observation/alert.** `FieldObservation` plus `observe-alerts.ts` stage/population/flowering/water-stress alerts with enabling tools `get_field_status`, `get_replant_advice`, `get_soil_report`.
- **Ledger/NAV settlement.** `perennialStandValueCents` (`scoring.ts:955-960`) uses `cumulativeQuality`, remaining life and establishment cost but **not** `alfalfaStandAgeFactor` (`crop-valuation.ts:60-87`) — age decay reaches harvest grade/value, not the standing-asset mark.
- **Source symbols.** `engine/phenology.ts#CropStage:35`, `#predictedFloweringDayFor:13`; `engine/crop-quality.ts#alfalfaStandAgeFactor:299`; `engine/agronomy.ts:1323`; `engine/crop-completion.ts:1522`; `engine/observe-views.ts:1286`, `:1537`.

## Defects

ALF-09 (Medium), ALF-10 (Medium), ALF-12 (Medium) as tabulated; the perennial stand does advance, but the agent cannot observe stand age and the advertised 0.65 floor is never reached before expiry.
