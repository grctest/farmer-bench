# Stage 3-4: advisory helpers and live settlement path

## Stage 3 - The advisory-only trap

**Verdict: partly stale premise; two helpers remain advisory.**

| Helper | Production callers | Classification |
|---|---|---|
| `pestDegreeDayPressure` | `field-work-advisory.ts:232`, `observe-alerts.ts:1930` | advisory forecast (not settlement) |
| `pestDailyGrowth` | none (`pests.ts:1062`) | advisory-only |
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:730`), `pestTreatmentDecision` (`:1003`) | settlement authority |
| `projectResistanceTrajectory` | none (`pests.ts:1192`) | advisory-only / unused |
| `pestTreatmentDecision` | `pests.ts:684`, `field-work-advisory.ts:176`, `info-economy.ts:707` | live decision surface |

**source-verified.** The sclerotinia-specific settlement does not rely on these
helpers: `sclerotiniaDiseasePressure` (`pests.ts:569-590`) is resolved directly
for dry bean/sunflower at harvest.

## Stage 4 - Live settlement path

**Verdict: pass.**

| Path | Symbol | Reaches sclerotinia? | Evidence |
|---|---|---|---|
| Zone infection | `diseaseInfectionPressure` via `crop-zones.ts:1648` | yes, while stage is flowering/grain_fill | **source-verified** |
| Harvest pressure | `sclerotiniaDiseasePressure` (`crop-completion-harvest.ts:1049-1052`) | yes, for `dry_bean` and `sunflower` | **source-verified** |
| Severity | `diseaseSeverityYieldFactor(diseasePressure, profile.maxYieldLossPct)` (`:1054-1057`) | yes | **source-verified** |
| Treatment credit | `sprayedProtectant` -> `1 - (1-untreated)*(1-efficacy)` (`:1035-1060`) | yes, if a fungicide completed inside the flowering window | **source-verified** |
| Grade | `diseaseGrade = 'US No. 2'` when factor < 0.92; `sclerotiniaTimingGrade` (`:1061-1073`) | yes | **source-verified** |
| Persisted marker | `settledPestProfileId` at Night (`agronomy.ts:2059-2072`) | yes during susceptible stages | **source-verified** |

Unlike the provisional potato diseases, this path actually mutates the
harvested lot. The only caveat is that the pressure fed in is the sticky season
peak (see stage 1-2), not a decayed current value.
