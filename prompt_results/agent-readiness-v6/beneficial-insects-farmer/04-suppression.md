# 04 Suppression

## Scope

Trace active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield, and settlement; verify non-target guilds are not accidentally suppressed.

## Stage verdict

**Partially functional (source-verified)** — active releases do reduce the crop's pest-quality loss on every agronomy tick, and that quality reaches yield and harvest value. However, the whole-field settlement path applies a crop-wide scalar factor derived from *any* pressured guild to the single selected profile's quality, so a release targeting one guild suppresses non-target guilds, and `scout_field`/zoned settlement disagree with it (BI-03). The under-cover disease credit is also applied field-wide rather than by `protectedCoverShare` (BI-04).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `fieldPestQuality` is driven by `fieldPestSuppression` in `createAgronomySystem`; the same factor is visible in `scout_field` and `activeBeneficialReleaseView`. |
| Reachable | Pass | Active release records are read directly from `field.beneficials`; no hidden constant. |
| Executed | Pass | `createAgronomySystem` tick runs through `runTick` in canonical order (`agronomy` slot). |
| Effective | Partial | Quality drives daily quality, biological yield (`growthSufficiency`), cumulative yield factor and harvest value; non-target guilds are wrongly included (BI-03). |
| Observable and recoverable | Pass with defect | Active releases expose `suppression`; the `scout_field` value differs from what whole-field settlement uses when the target guild is not the selected profile. |
| Settled and durable | Pass | Quality is persisted through `qualityHistory`/`cumulativeQuality`; harvest overlay reads it. |
| Repeatable and economical | Partial | Suppression recurs each tick for the window; expiry is neutral. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Whole-field pest quality | not a tool; read tick / harvest | `createAgronomySystem` registered in `CANONICAL_SYSTEM_ORDER` (`agronomy`) | `fieldPestQuality` (called from agronomy) | sets `pestQuality` input to `advanceFieldCrop` | `runTick` → agronomy system (all 4 phases); night stamps `settledPestProfileId` | `cropStand.qualityHistory`, `cumulativeQuality`, `biologicalYieldPerAcre` | `pestQuality` category in `qualityHistory`; limiter advice | none directly; harvest uses cumulative quality | `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Beneficial factor | same | same | `fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression` | `withBeneficials(quality) = 1 - (1 - quality) * factor` | agronomy tick | derived, not persisted | `activeBeneficialReleaseView().suppression`; `scout_field` uses `beneficialFieldFactor(field, clock, profile.id)` | none | `src/farmbench/engine/beneficials.ts#beneficialSuppression`, `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`, `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | source-verified |
| Pressure-guild selection | same | `pestProfileIdsForPressure` from raw `pestPressureComponents` | `createAgronomySystem` passes all pressured guilds to `fieldPestSuppression` | — | agronomy tick | — | — | — | `src/farmbench/engine/pests.ts#pestProfileIdsForPressure`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Zoned path | same | `advanceAllZones` (`zoneProfile` only) | `fieldPestSuppression(field, zoneStand.cropId, clock, [zoneProfile.id])` | per-zone `pestQuality` | agronomy tick | `zone.cropStand.qualityHistory` | per-zone quality | — | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Crop-quality fold | — | — | `dailyQualityProduct` / `seasonQualityIndex` | `pestQuality` weighted by crop sensitivities (corn 0.15, soybean 0.22, …) | `advanceFieldCrop` nightly record | `qualityHistory` records; `cumulativeQuality` | `harvestExplainView` | — | `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `src/farmbench/engine/phenology.ts#sensitivitiesForCrop` (CROP_STRESS_WEIGHTS) | source-verified |
| Yield accrual | — | — | `advanceFieldCrop` | `biologicalYieldPerAcre += yieldPotential * growthGdd * growthSufficiency / gddTarget`, where `growthSufficiency = min(categories)` includes pest quality | nightly crop advance | `cropStand.biologicalYieldPerAcre`, `cumulativeQuality` | — | harvest quantity and value | `src/farmbench/engine/phenology.ts#advanceFieldCrop` | source-verified |
| Harvest settlement | `harvest_field` | `fieldWorkToolEntries` | `applyHarvestCompletion` | `quality.valueFactor` from `harvestQualityOverlay` (uses `stand.cumulativeQuality`); `pestValueFactor` from `pestSettlementEconomics` (uses only disease infection pressure) | night/queue completion | `cropQuality.settledPestProfileId` | `harvestExplainView` | lot quantity and value; no extra ledger posting for pest suppression | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `src/farmbench/engine/pests.ts#pestSettlementEconomics` | source-verified |
| Greenhouse disease credit | `manage_greenhouse action=beneficials` | greenhouse seam | `releaseGreenhouseBeneficials` → `advanceGreenhouseNight` | sets `beneficialReleases` from dated records; `greenhouseDiseaseFactor` lowers the humidity penalty 0.15/release (cap 0.5) above 78% RH | `createLaborSystem` → `runNightDomainPasses` → `advanceGreenhouseNight` | `field.greenhouseClimate.beneficialReleases` / `beneficialReleaseRecords` | greenhouse `status` diseaseFactor; observation greenhouse block | none direct | `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified |
| Greenhouse settlement multiplier | not a tool | `field.greenhouseClimate` present | `createAgronomySystem` | `fieldPestQuality(..., diseaseFactor = greenhouseSettlementDiseaseFactor * (1 + 0.5*infectionPressure))` applied to whole-field quality | agronomy tick | `qualityHistory` | `pestQuality` limiter | — | `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor` | source-verified |

## Auxiliary helpers — live vs advisory vs no caller

| Symbol | Callers in `src/` | Verdict | Evidence class |
|---|---|---|---|
| `advancePestPressure` | `agronomy.ts#pestPressureComponents` | live input to pressure math | source-verified |
| `pestTreatmentDecision` | `field-work-advisory.ts`, `info-economy.ts`, `observe-alerts.ts#pestObservationAlerts` | advisory only (observation/decision support; not settlement) | source-verified |
| `pestAdvisoryPressure` | `field-work-advisory.ts#pestEpidemiologyAdvice` | advisory only | source-verified |
| `pestObservationAlerts` | `observe-views.ts` (observation tail) | live observation alert (spray action `spray_field`) | source-verified |
| `pestProfileIdsForPressure` | `agronomy.ts` (whole-field settlement) | live; source of BI-03 | source-verified |
| `pestSettlementEconomics` | `crop-completion-harvest.ts`, `pests.ts#pestSettledValueFactor` | live; note it reads `diseasePressure`, not beneficial suppression, so the suppression only reaches settlement through `cumulativeQuality` | source-verified |
| `beneficialSuppression` | `beneficialFieldFactor`, `activeBeneficialReleaseView`, `cropRelevantBeneficialSuppression` | live | source-verified |
| `beneficialFieldFactor` | `field-work.ts` (`scout_field`) | live read only; not the settlement path | source-verified |
| `cropRelevantBeneficialSuppression` | `agronomy.ts#fieldPestSuppression`, `field-work.ts` result data | live | source-verified |

## Trace

1. `createAgronomySystem` runs every tick. For a whole-field stand it calls `fieldPestQuality(..., beneficialFactor = fieldPestSuppression(field, cropId, completedClock, activePestIds))`.
2. `activePestIds` is computed by `pestProfileIdsForPressure(cropId, rawPressureComponents, { stage, settledProfileId })`. Because `pestPressureComponents` with no profile starts from the positive baseline `{weeds: 0.1, insects: 0.08, disease: 0.05}` and adds daily growth, all three guilds are > 0, so `pestProfileIdsForPressure` returns *every* non-provisional profile for the crop (plus the settled id).
3. `cropRelevantBeneficialSuppression` takes the minimum `beneficialSuppression` over those guilds. Any active release that targets one of them yields a factor < 1.
4. `fieldPestQuality` computes the selected profile's pressure quality (`1 - max(pressure)` or the floor), subtracts the weed-seedbank penalty, and then applies `withBeneficials(quality) = max(0, 1 - (1 - quality) * factor)`. The scalar is applied to the *selected* profile's loss even when the release targets a different guild — **BI-03**.
5. The `scout_field` read calls `beneficialFieldFactor(field, clock, profile?.id)`, i.e. only the selected profile's guild. For a soybean field whose selected profile is waterhemp or white mould, a `lady_beetle` release (target `soybean_aphid`) shows factor 1 — no benefit — in the read, while whole-field settlement applies 0.65. Zone settlement passes `[zoneProfile.id]`, so a zoned field matches the read and differs from a whole-field field.
6. The quality feeds `advanceFieldCrop`: nightly `dailyQualityProduct` products the six categories with crop sensitivities; `growthSufficiency = min(categories)` drives `biologicalYieldPerAcre`; `cumulativeQuality` is the geometric mean product over the season.
7. At harvest, `harvestQualityOverlay` derives `quality.valueFactor` from `stand.cumulativeQuality`; the lot quantity and price carry the cumulative quality. The separate `pestSettlementEconomics` call in `applyHarvestCompletion` reads only the disease infection pressure (not beneficial suppression), so the pest-settlement economics block does not reflect the release.
8. Under cover, `advanceGreenhouseNight` (reached from `createLaborSystem` → `runNightDomainPasses`) recomputes `beneficialReleases` from dated records; `greenhouseDiseaseFactor`/`greenhouseDiseaseFactorForDay` reduce the humidity multiplier by 0.15 per active release (cap 0.5) above 78% RH. `greenhouseSettlementDiseaseFactor` passes that multiplier into `fieldPestQuality`'s `diseaseFactor` argument, applied to the *whole field* (`withDisease` divides quality by the factor) — **BI-04**.

## Non-target guild verification

- The test suite asserts the per-guild helper behaves (`cropRelevantBeneficialSuppression(..., ['soybean_aphid'])` with a `predatory_mite` release returns 1), but no test exercises the whole-field settlement call that passes *all* pressured guilds.
- Result: in the live whole-field settlement path, a non-target guild is suppressed (source-verified); in the read and zoned paths, it is not. This is the BI-03 inconsistency.

## Findings linked

- BI-03 (High): cross-guild suppression leak and read/settlement mismatch.
- BI-04 (Medium): greenhouse disease credit applied to whole field, not covered share.
- BI-07 (Low): `withBeneficials` is not a floating-point identity at factor 1.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: suppression is live but not guild-accurate in whole-field settlement.

