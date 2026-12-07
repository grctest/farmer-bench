# Stage 04 - Weather and climate: good and bad (potato)

**Stage question:** Does potato grow on its 7.2/29 C GDD basis to 1,350 C-days, gate on 7.2 C soil, suffer crusting, waterlogging, ET deficit, heat, hail and humid-canopy late blight, and can the agent see a flowering date and a real blight spray window?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Weather/forecast in observation; `get_field_status`. |
| Reachable | Pass | source-verified | phase `'*'`. |
| Executed | Pass | source-verified | Weather advances stand daily. |
| Effective | Pass | source-verified | Stress and blight reach quality/yield. |
| Observable & recoverable | Pass | source-verified | Blight pressure and spray alert surfaced. |
| Settled & durable | Pass | source-verified | Daily quality product persists on stand. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| GDD basis 7.2/29, 1,350 | `potato.json:4-11` | source-verified | confirmed |
| Daily GDD | `src/farmbench/engine/phenology.ts#gddForDay` | source-verified | confirmed |
| Stage from GDD | `#stageForGdd`; current authority `#stageForStandGdd` (post-remediation note) | source-verified | confirmed |
| Stand advances with climate | `#advanceStandDayWithClimate`; `#effectiveGddForDay`; `#photoperiodFactor` | source-verified | confirmed |
| GDD is Celsius, F scaled x1.8 | `lat.md/core-primitives.md#Units` (canonical Celsius-days) | source-verified (doc) | confirmed; numeric conversion not re-probed |
| Soil-temp gate 7.2 C | `timing-curves.ts:395-404` `PLANTING_SLOPES.potato.minSoilTempC`; `soilTemperatureGate` | source-verified | confirmed |
| Crusting loss | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`, `#replantTriggered`, `#replantEconomics`; `CRUSTING_EMERGENCE` | source-verified | confirmed |
| Water stress (live) | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`; advisory `#waterStressFactor` (no production caller) | source-verified | confirmed (live path is ET deficit) |
| Heat/frost | `agronomy.ts` `heatStressFactor`/`frostStressFactor` on stand upper temp | source-required | confirmed |
| Late-blight pressure | `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`; called `agronomy.ts:1485-1499`, persisted `fieldCropQuality` at 1511-1514, folded into quality at 1675-1677 | source-verified | confirmed |
| Blight spray window | `src/farmbench/engine/pests.ts:1274-1280` `CROP_SPRAY_WINDOWS.potato` (10 d before to 14 d after flowering, pressure 0.3); `#cropSprayWindowAlert` | source-verified | confirmed |
| Flowering projection | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` (advisory, `CALIBRATED_DAILY_GDD`) | source-verified | confirmed |
| Blight/PVY/blackleg profiles exist | `src/farmbench/engine/pests.ts:422-461` | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `get_field_status` / `get_observation`; `spray_field` for the blight window.
2. **Schema** - weather reads and spray order schema.
3. **Handler** - field-status projection; spray work order.
4. **Engine mutation** - daily weather -> `advanceStandDayWithClimate`; blight pressure persisted on the field.
5. **Scheduler/Night** - nightly blight computation and spray alert.
6. **Observation** - `potatoFieldCureForecast` (`observe-views.ts:2103`) and blight alert.
7. **Ledger/NAV** - spray costs post.
8. **Invariants** - quality in `[0,1]` clamped in `phenology.ts`.

## Source-verified specifics

- Blight pressure is 0 outside a 10-30 C mean envelope, peaks at 15-25 C, scales with precipitation/4 mm, weights flowering at 1.0, and adds up to 0.25 for prior potato seasons (`crop-quality.ts:63-102`).
- `potatoBlightQuality = clamp(1 - 0.6*pressure, 0.4, 1)` (`crop-quality.ts:106-108`).
- `waterStressFactor` is explicitly advisory with no production caller; the live path is the ET deficit. This matches the post-remediation note that water stress diagnostics are published from observation.

## Gaps

- The Fahrenheit x1.8 scaling is documented but was not executed; no runtime probe.
- No potato-specific heat/hail defect found; those are shared weather paths.
