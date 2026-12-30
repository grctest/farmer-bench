# Stage 4 — Live settlement path

## Scope

`advancePestPressure` (called from `agronomy.ts`), `diseaseInfectionPressure` via `crop-zones.ts`, and `sclerotiniaDiseasePressure` via `crop-completion-harvest.ts` (where applicable) change persisted crop/zone quality or yield for `corn_rootworm`, not just an advisory figure.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Live caller | whole-field Night `agronomy` calls `fieldPestQuality` -> `pestPressureComponents` -> `advancePestPressure` (`pestPressureComponents` at `agronomy.ts:1116`) | `agronomy.ts:1688`, `agronomy.ts:1789`, `agronomy.ts:915-1033` | `source-verified` |
| Persisted quality | `cropQuality.pestQuality = pestQ` (`agronomy.ts:2066`); `cropQuality.settledPestProfileId = settledProfile.id` on Night (`agronomy.ts:2105-2112`) | `source-verified` |
| Yield consequence | `pestQuality` is a daily sample -> `cumulativeQuality` (`phenology.ts:867`, `1000-1040`, weight 0.15 for corn/corn_early at `phenology.ts:928`) -> `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion-harvest.ts:753`, `yield.ts:29-34`) | `source-verified` |
| Zoned path | per-zone `zonePest` -> `zone.cropStand.cumulativeQuality` (`agronomy.ts:2236-2286`, `agronomy.ts:2351`) | `source-verified` |
| `diseaseInfectionPressure` | live via `crop-zones.ts#cropWeatherStress` (`crop-zones.ts:2083-2098`) for corn/soybean disease only; not used for the insect profile | `source-verified` |
| `sclerotiniaDiseasePressure` | live for `dry_bean`/`sunflower` only (`crop-completion-harvest.ts:335`), not applicable to `corn_rootworm` | `source-verified` |
| Parity gap | zoned `fieldPestQuality` passes `{ weather }` only; whole field passes `{ degreeDays }` only | `agronomy.ts:2286` vs `agronomy.ts:1789` | `source-verified` (F-01) |

## Trace

1. `runTick` (`tick.ts:88`) runs `agronomy` at the Night phase.
2. Agronomy computes `pestQ` from `fieldPestQuality` and writes it to `advanced.cropQuality.pestQuality`; `settledPestProfileId` is stamped only on Night.
3. `advanceFieldCrop` -> `advanceCropStandTick` -> `dailyQualityProduct(...)` -> `seasonQualityIndex` -> `stand.cumulativeQuality` (`phenology.ts:867`).
4. At harvest, `biologicalYieldPerAcre = biologicalYield(potential, cumulativeQuality)` and `harvestedYield(...)` plus `testWeightBand(grainTestWeightBand(crop.id, cumulativeQuality))` consume the persisted quality.
5. Zone path does the same through `advanceAllZones` / `qualityForZone`.

## Verdict

**Partially functional (source-verified).** The whole-field live pressure reaches persisted quality and harvested yield. The zoned path reaches persisted zone quality but omits the degree-day share, so zoned and whole-field corn rootworm pressure disagree (F-01).

## Findings

- F-01 (Medium): zoned/whole-field pressure input parity.
