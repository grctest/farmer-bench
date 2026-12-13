# Stages 3-4 - Advisory-only helpers vs the live settlement path (dry bean sclerotinia)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Caller counts from `src/` (tests excluded).

## Stage 3 - The advisory-only trap

| Helper | Definition | Production callers | Classification |
|---|---|---|---|
| `pestDegreeDayPressure` | `pests.ts:905` | `field-work-advisory.ts:232`, `observe-alerts.ts:2073`, `observe-views.ts:2698` | Advisory only |
| `pestDailyGrowth` | `pests.ts:1062` | none | Dead export |
| `pestLossBand` | `pests.ts:1132` | `pestSettlementEconomics` (`:730`), `pestTreatmentDecision` (`:1003`), `observe-views.ts:2702` | Has a settlement consumer |
| `projectResistanceTrajectory` | `pests.ts:1192` | none | Advisory only |
| `pestTreatmentDecision` | `pests.ts:963` | `pestObservationAlerts` (`:684`), `field-work-advisory.ts:176`, `info-economy.ts:711` | Alert/advisory |
| `sclerotiniaDiseasePressure` | `pests.ts:569` | `crop-completion-harvest.ts:1049`, `observability.ts:701`/`:2894`, `observe-alerts.ts:1292`/`:1312` | **Live in the whole-field harvest branch** |

The prompt says `crop-completion.ts#sclerotiniaDiseasePressure`; the symbol is defined in `pests.ts:569` and called from `crop-completion-harvest.ts:1049` (and observation reads), not `crop-completion.ts`. It does resolve `dry_bean_sclerotinia` from `PEST_PROFILES` for both hosts (DS-5).

## Stage 4 - Live settlement path

| Gate | Evidence | Result |
|---|---|---|
| **Exposed** | `spray_field` (`field-work.ts:369`), `harvest_field` (`:645`), `scout_field` (`:698`) | Pass |
| **Reachable** | Spray needs inventory, a fresh scout, no duplicate, label gates; harvest needs a mature stand (`crop-completion-harvest.ts:416`) | Pass |
| **Executed (whole field)** | `applyHarvestCompletion` (`crop-completion-harvest.ts:376`) with the dry-bean/sunflower branch at `:1029-1074` | Pass |
| **Executed (zoned, default)** | `settleZonedHarvest` (`crop-zone-commit.ts:306`) has branches only for winter wheat/barley (`:471-533`) and potato; dry bean/sunflower fall through with `diseasePressure = 0` and `diseaseValueFactor = 1`. The whole-field completion is skipped for zoned D/E orders (`scheduler/index.ts:2599-2631`) | **DS-1** |
| **Effective** | Whole-field: `sclerotiniaDiseasePressure` -> `diseaseSeverityYieldFactor(pressure, 0.25)` (`yield.ts:453-464`) -> fungicide credit at 0.6 -> grade `US No. 2` if factor < 0.92 -> `sclerotiniaTimingGrade` (sample at >= 0.55, `crop-quality.ts:2054-2072`) | Pass whole-field, absent zoned |
| **Persisted state** | `stand.infectionPressure`/`leafWetnessHours` written only when positive (`agronomy.ts:1934-1936`, merge `crop-zones.ts:1817-1828`); `field.cropQuality.settledPestProfileId` at `agronomy.ts:2020-2034` | Pass, sticky (DS-2) |
| **Observable** | Head-rot alert for sunflower/dry bean at infection pressure >= 0.3 naming `spray_field` (`observe-alerts.ts:1288-1305`); dry-bean spray window (`pests.ts:1253-1261`, wired `observe-alerts.ts:1321-1328`); scout card `epidemiology` | Pass for dry bean; no sunflower window (DS-4) |
| **Settled** | Lot grade/value in the whole-field return (`crop-completion-harvest.ts:1334-1357`); single ledger posting on spray | Pass whole-field |
| **Repeatable** | Rotation memory prices a tight dry-bean/sunflower return via the shared Sclerotinia host group (`lat.md/crops.md:71` `refinedRotationQualityFactor`); second season not runtime-probed | Pass (source) |

## Verdict for stages 3-4

The helper is live in the whole-field path, but the default zoned harvest bypasses it (DS-1), and the persisted pressure never decays (DS-2).
