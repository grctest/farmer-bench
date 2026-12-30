# 4. Live settlement path

## Scope

Verify that live pressure actually changes persisted crop/zone quality or yield for waterhemp, not just an advisory figure.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Live pressure in daily Agronomy | `agronomy.ts#createAgronomySystem` → `pestPressureComponents` → `fieldPestQuality` | source-verified | `settledProfile` is chosen per field per tick; `pestQ` is computed |
| Persisted crop stand | `agronomy.ts` → `crop-completion.ts#advanceFieldCrop` → `phenology.ts#advanceCropStandTick` | source-verified | `pestQuality` feeds `dailyGrowthSufficiency` → `biologicalYieldPerAcre` and `cumulativeQuality` |
| Persisted settled profile | `agronomy.ts` Night stamp `cropQuality.settledPestProfileId` | source-verified | written at Night only for the selected profile |
| `diseaseInfectionPressure` via crop zones | `crop-zones.ts#cropWeatherStress` (line ~2083) | source-verified | only for a disease profile; waterhemp (weed) has no infection-pressure channel |
| `sclerotiniaDiseasePressure` via harvest | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | source-verified | dry bean / sunflower only; not applicable to waterhemp |
| Harvest weed loss | `crop-completion-harvest.ts#applyHarvestCompletion` | source-verified | waterhemp reaches the lot through `stand.cumulativeQuality` (test weight / grade) and `biologicalYieldPerAcre`; harvest `pestSettlementEconomics` is disease-gated (`stand.infectionPressure > 0`) |

## Trace

- **Exposed:** internal engine helpers; no tool exists to inject pressure.
- **Reachable:** every planted field runs the Agronomy slot every tick of the 365-day clock.
- **Executed:** `pestPressureComponents` → `fieldPestQuality` → `advanceCropStandTick` → persisted after each tick.
- **Effective:** `pestQuality` scales daily growth sufficiency and `cumulativeQuality`, so an uncontrolled waterhemp outbreak lowers bushels and can downgrade test weight.
- **Observable:** `fieldPestQuality` is read by `scout_field` and `get_field_status`; scouting history persists bounded entries.
- **Settled:** the downgraded lot is created at harvest and priced at every sale outlet from persisted lot state (not a report).

## Status

- Evidence class: `source-verified`
- Outcome: **live quality/yield path present**; harvest-level `pestSettlementEconomics` is disease-only
- Related finding: F-04
