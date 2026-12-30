# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime (fixed-seed dispatcher) probe was run in this pass.

## Evidence classes

- `source-verified`: every claim in the stage files was re-read from the current
  tree in this pass.
- `committed-artifact`: not used as proof beyond the cited test files (which
  were not executed).
- `runtime-probed`: none.
- `historical`: used only to note the prior report's F-01 error.

## Required anchors (all resolved, current source)

| Anchor | File | Present | Exported | Note |
|---|---|---|---|---|
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | yes | yes | contains `potato_late_blight` (line 427) |
| `#pestDegreeDaysForDay` | yes | yes | yes | line 882 |
| `#leafWetnessHours` | yes | yes | yes | line 910 |
| `#diseaseInfectionPressure` | yes | yes | yes | line 1002 |
| `#pestDegreeDayPressure` | yes | yes | yes | line 1039, advisory callers only |
| `#pestDailyGrowth` | yes | yes | yes | line 1186, zero callers (F-06) |
| `#pestLossBand` | yes | yes | yes | line 1256, live via `pestSettlementEconomics` |
| `#projectResistanceTrajectory` | yes | yes | yes | line 1308, advisory |
| `#pestTreatmentDecision` | yes | yes | yes | line 1097, alerts/advice |
| `#economicThresholdPressure` | yes | yes | yes | line 1146, live |
| `#pestAdvisoryPressure` | yes | yes | yes | line 1059 |
| `#pestCropValueCentsPerAcre` | yes | yes | yes | line 715 |
| `#pestSettledValueFactor` | yes | yes | yes | line 727; bypassed for disease profiles (F-07) |
| `src/farmbench/engine/agronomy.ts#advancePestPressure` (imported, defined in pests.ts) | yes | yes | yes (in pests.ts) | prior report was wrong |
| `agronomy.ts#pestPressureComponents` | yes | yes | yes | line 915 |
| `agronomy.ts#fieldPestQuality` | yes | yes | yes | line 1047 |
| `agronomy.ts#fieldMoaResistance` | yes | yes | yes | line 627 |
| `crop-zones.ts#cropWeatherStress` | yes | yes | yes | calls `diseaseInfectionPressure` |
| `crop-quality.ts#potatoBlightPressure` | yes | yes | yes | line 87 |
| `crop-quality.ts#potatoBlightQuality` | yes | yes | yes | line 131 |
| `crop-quality.ts#potatoCureOutcome` | yes | yes | yes | line 161 |
| `crop-quality.ts#potatoBlightTimingAdjustment` | yes | yes | yes | line 2222 |
| `crop-completion.ts#potatoBlightProtectantWindow` | yes | yes | yes | line 1335 |
| `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | yes | yes | yes | line 297; not applicable to potato |
| `crop-zone-commit.ts#settleZonedHarvest` | yes | yes | yes | line 395; no potato branch (F-01) |
| `application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | line 1814 |
| `beneficials.ts#beneficialSuppression` | yes | yes | yes | line 489 |
| `beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | line 464 |
| `wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | live for potato (vole/rabbit) |
| `observe.ts#buildObservation` | yes | yes | yes | publishes `pestIncidentAdvisory` |
| `observe-views.ts` `pestObservationAlerts` spread | yes | yes | yes | line 7640 |
| `observe-alerts.ts` `cropSprayWindowAlert` | yes | yes | yes | line 1705 |
| `scoring.ts#scoreFarmRun` | yes | yes | yes | line 1408 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | blight bound at `invariants-sensing-marketing-water.ts:154` |
| `tick.ts#runTick` | yes | yes | yes | asserts each tick, line 122 |

## Documents read

`lat.md/precision-agronomy.md`, `crops.md`, `weather.md`,
`compliance-trade.md`, `enterprise-economics.md`, `scoring.md`,
`finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`
and `tools.md` (pest-related sections); root `README.md`; `CHANGELOG.md`.

## Not verified

- No fixed-seed dispatcher run; economic viability and second-season
  repeatability are source-derived only.
- `bun test` was deliberately not run per audit instructions.
