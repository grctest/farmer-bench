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

**source-verified.** Waterhemp shares the seedbank and resistance machinery
with the weed-tool ladder (`advanceWeedSeedbank` at `agronomy.ts:1425`;
`weedToolDecision` at `crop-operations.ts:1616` and
`spatial-nutrients-spray-health.ts:757`).

## Stage 4 - Live settlement path

**Verdict: partial.**

| Path | Symbol | Reaches waterhemp? | Evidence |
|---|---|---|---|
| Daily pressure | `advancePestPressure` at `agronomy.ts:924` | yes, weed guild via `fieldPestQuality` (`agronomy.ts:1053-1069`, `:1631-1674`) | **source-verified** |
| Zone infection | `diseaseInfectionPressure` via `crop-zones.ts:1648` | no (disease profiles only) | **source-verified** |
| Sclerotinia | `sclerotiniaDiseasePressure` | no (dry bean/sunflower) | **source-verified** |
| Harvest pest value | `pestSettledValueFactor` (`crop-completion-harvest.ts:1245-1253`) | **no when `diseasePressure <= 0`**, because the guard skips the factor | **source-verified** |
| Seedbank | `advanceWeedSeedbank` (`agronomy.ts:1425-1436`) | yes | **source-verified** |

The weed guild therefore does change persisted crop quality through
`fieldPestQuality` (including the seedbank penalty at `agronomy.ts:1022`), but
the profile-specific harvest settlement is bypassed for weeds whenever the
harvest branch computed no disease pressure.
