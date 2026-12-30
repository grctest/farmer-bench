# Stage 4 — Live settlement path

## Scope

Verify `advancePestPressure` (called from `agronomy.ts`), `diseaseInfectionPressure` via `crop-zones.ts`, and `sclerotiniaDiseasePressure` via `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` where applicable actually change persisted crop/zone quality or yield for `fusarium_head_blight`.

## Verdict: Fully functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bounded per-day pressure advance | `pests.ts#advancePestPressure` (line 87) | source-verified | pass — called from `agronomy.ts#pestPressureComponents` (line 966) on every per-field tick |
| Pressure feeds live quality | `agronomy.ts#fieldPestQuality` (line 1047) | source-verified | pass — selected profile's guild only; susceptible stage gating zeroes pressure outside flowering; `pestQuality(pressure)` becomes daily `pestQuality` on the stand |
| Disease pressure persisted | `crop-zones.ts#cropWeatherStress` (2000) → `infectionPressure` | source-verified | pass — derived from `diseaseInfectionPressure` using `stand.gddAccrued`, live leaf-wetness hours, `CANOPY_SUSCEPTIBILITY_BY_STAGE` and field history; 0.3× when a recent disease spray exists |
| Persisted to the stand | `crop-zones.ts#withStandTelemetry` (1948) | source-verified | pass — `infectionPressure` + `leafWetnessHours` are stamped onto `field.cropStand` |
| Live disease quality divisor | `agronomy.ts:1783–1789` | source-verified | pass — `fieldPestQuality(..., (greenhouse)* (1 + 0.5*infectionPressure), ...)` divides quality by that factor, so higher persisted pressure lowers `cumulativeQuality` and hence harvested yield |
| Zoned field path | `agronomy.ts:2217–2270` | source-verified | pass — computes per-zone pressure and `zonePest` quality via the same helpers |
| Harvest settlement reads persisted pressure | `crop-completion-harvest.ts:1203–1231` | source-verified | pass — wheat/barley combine `stand.infectionPressure` with persisted `leafWetnessHours / threshold` and pass it to `fusariumTimingAdjustment` |
| Zoned harvest parity | `crop-zone-commit.ts:584–620` | source-verified | pass — same timing helper on the zoned commit path |
| `sclerotiniaDiseasePressure` | `pests.ts:683`, `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` (297) | source-verified | **not applicable** — only `dry_bean`/`sunflower`; fusarium does not go through it |
| `advancePestPressure` alone is not a persisted accumulator | `pestPressureComponents` recomputes from seed each tick; the persisted pressure is `infectionPressure` | source-verified | note — the live persisted variable for head blight is `stand.infectionPressure`, not the `PestPressure` struct |

## Operational trace

- **Public tool/action:** no direct tool; the pressure is observed through `scout_field`, `get_field_status` and the observation alerts (`crop:infection`, `crop:spray_window`, `pest:threshold`, `pest:forecast`).
- **Handler / engine mutation:** `agronomy.ts` per-field tick → `cropWeatherStress` → `infectionPressure`; `fieldPestQuality` → `pestQuality`; `withStandTelemetry` → `field.cropStand`.
- **Scheduler / Night caller:** `src/farmbench/engine/tick.ts#runTick` (83) drives the agronomy system on every phase; `settledPestProfileId` is stamped only on the Night phase (`agronomy.ts:2100–2110`).
- **Persisted state / invariants:** `field.cropStand.infectionPressure`, `field.cropStand.leafWetnessHours`, `field.cumulativeQuality`; `state/invariants.ts#assertCropStands` validates `cumulativeQuality` in 0–1 but not `infectionPressure`/`leafWetnessHours`.
- **Observation / alert:** `crop:infection:<field>` at ≥ 0.5; `crop:spray_window:<field>` (barley only); `pest:threshold:<field>:<profileId>`.
- **Ledger / NAV / scoring:** no direct posting at this step; the loss is realized at harvest (stage 6) and reflected in lot value/NAV.
- **Exact symbols:** `agronomy.ts#pestPressureComponents`, `#fieldPestQuality`, `crop-zones.ts#cropWeatherStress`, `#withStandTelemetry`, `pest.ts#diseaseInfectionPressure`.
- **Evidence class:** `source-verified`.
