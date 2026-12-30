# Stage 4 — Live settlement path

## Scope

Verify `advancePestPressure` (called from `agronomy.ts`), `diseaseInfectionPressure` via `crop-zones.ts`, and `sclerotiniaDiseasePressure` via `crop-completion-harvest.ts` (where applicable) actually change persisted crop/zone quality or yield for `white_mould`, not just an advisory figure.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| `advancePestPressure` live | imported by agronomy; called inside `pestPressureComponents` on every agronomy tick | `agronomy.ts:95`, `966`; `pests.ts:87` | source-verified |
| Whole-field quality write | `fieldPestQuality` → `pestPressureComponents` (with `white_mould` profile and stage) → `pestQ` → `advanceFieldCrop({pestQuality: pestQ})`; persisted in `cropQuality.pestQuality` | `agronomy.ts:1047-1135`, `1729-1795`, `2066` | source-verified |
| Whole-field profile stamp | `cropQuality.settledPestProfileId = settledProfile.id` on Night when a profile is selected (white_mould on soybean flowering/grain_fill) | `agronomy.ts:2100-2113` | source-verified |
| `diseaseInfectionPressure` persistence | `cropWeatherStress` → `withStandTelemetry` writes `stand.infectionPressure` and `leafWetnessHours` | `crop-zones.ts:2083-2112`, `agronomy.ts:2009-2015`, `crop-zones.ts:1949-1960` | source-verified |
| Harvest settlement | soybean/corn branch: `diseasePressure = stand.infectionPressure`; `diseaseFactor = diseaseSeverityYieldFactor(pressure, profile.maxYieldLossPct)`; `diseaseGrade = factor < 0.92 ? 'US No. 2' : null`; folded into `settledValueFactor` and final lot grade | `crop-completion-harvest.ts:1255-1285`, `1446-1449`, `1540-1562` | source-verified |
| Zoned parity | `crop-zone-commit.ts` mirrors the same soybean/corn branch and `diseaseValueFactor` per zone | `crop-zone-commit.ts:625-650` | source-verified |
| `sclerotiniaDiseasePressure` | returned early for any crop other than `dry_bean`/`sunflower`; not applicable to soybean | `crop-completion-harvest.ts:297-323`, `pests.ts:683-712` | source-verified |
| Invariants | `cropStand.cumulativeQuality` bounded 0..1 and quality accumulator bounded; `assertStateInvariants` runs each tick; `infectionPressure` itself is not bounded | `invariants.ts:1190-1210`, `256`; `tick.ts:122` | source-verified (F-09) |

## Trace

1. `runTick` (`tick.ts:83`) → agronomy system → per-field loop.
2. `pestPressureComponents` seeds a `PestPressure` via `advancePestPressure`, selects `white_mould` via `profileForCropState`, and returns the disease component scaled by `pestDegreeDayShare` (stage-gated to `flowering`/`grain_fill`).
3. `fieldPestQuality` folds the disease profile's pressure into a 0..1 quality, `advanceFieldCrop` persists it as a daily sample, and `seasonQualityIndex` updates `stand.cumulativeQuality` (`phenology.ts:867`, `1022`, `1071`).
4. In parallel, `cropWeatherStress` writes `stand.infectionPressure` from `diseaseInfectionPressure` (GDD × leaf wetness × stage canopy × inoculum), reduced to 30% after a recent completed fungicide.
5. On Night the field is stamped with `cropQuality.settledPestProfileId = 'white_mould'` (when the stage is susceptible).
6. At harvest, the soybean branch reads persisted `stand.infectionPressure`, computes `diseaseSeverityYieldFactor`, and folds `diseaseFactor` into `settledValueFactor` and the lot grade.
7. `assertStateInvariants` runs inside `runTick` before state is returned.

## Verdict

**Functional (source-verified).** `advancePestPressure` and `diseaseInfectionPressure` both reach persisted crop quality and the harvested lot's grade/value for soybean; the separate Sclerotinia path is correctly excluded for soybean. The known weaknesses are modelling/observation (F-04, F-05), not a missing caller.

## Findings

- F-04 (Medium): live treated loss uses a 0.3 multiplier instead of `treatmentEfficacy` 0.55.
- F-05 (Medium): `infectionPressure` is sticky / undecayed.
- F-09 (Low): `infectionPressure`/`leafWetnessHours` are not bounded by the invariant sweep.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `spray_field` (`field_work`/`spray`, `M/A/E`); `harvest_field` (`field_work`/`harvest`, `M/A/E`) | `field-work.ts:348`; `registry-work-order-harvest.ts` | source-verified |
| Exact schema | `spray_field` fallback keys + `ZONE_SCOPE_PROPERTIES`; `harvest_field` required `fieldId` | `schema-extras.ts:17`; `registry.ts:882-930` | source-verified |
| Registration / availability predicate | `TOOL_REGISTRY` order 15 / 18; phase-filtered by `availableToolsForState` | `registry.ts:1092` | source-verified |
| Handler | `spray_field` invoke → `createSprayWorkOrder`; harvest completion → `applyHarvestCompletion` | `field-work.ts:348`; `crop-completion-harvest.ts:1290-1600` | source-verified |
| Engine mutation | agronomy (`pestPressureComponents` / `fieldPestQuality`) → `cropQuality.pestQuality`; `cropWeatherStress` → `cropStand.infectionPressure`; harvest `settledValueFactor` and `grade` | `agronomy.ts:1688-1768`, `2066`, `2100-2113`; `crop-completion-harvest.ts:1255-1285`, `1450-1470` | source-verified |
| Scheduler / Night caller | `advanceFieldCrop` via `runTick` → agronomy Night; `weedCompletionCharges` on Night | `tick.ts:88`; `agronomy.ts:2419` | source-verified |
| Persisted state & invariants | `FieldState.cropStand.infectionPressure`; `cropQuality.settledPestProfileId`; `cropStand.cumulativeQuality` (0..1 invariant) | `invariants.ts:1190-1210` | source-verified |
| Observation / alert | `get_disease_risk`, `pestIncidentAdvisory`, `crop:infection`, harvest report | `observe.ts:6152`; `observe-alerts.ts:1659` | source-verified |
| Ledger / NAV settlement | harvest lot `valueCentsPerUnit` → `scoreFarmRun` inventory; treatment charge at Night | `scoring.ts:852-854`; `agronomy.ts:2419` | source-verified |
| Exact source symbol | `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`, `applyHarvestCompletion` | `pests.ts:87`, `1002`, `683`; `crop-completion-harvest.ts:297` | source-verified |
| Evidence class | source-verified | — | — |
