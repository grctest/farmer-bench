# Flowering-heat and shatter farmer - environmental readiness audit (v2)

Source-only audit of the reproductive-stage tech tree: GDD stage tracking -> anthesis
heat -> grain-set loss -> late dryness -> shatter -> harvest settlement. Runtime
behavior was **not re-probed**.

**Verdict: READY WITH CAVEATS.** Stage tracking, heat loss, shatter and harvest
settlement are all live and single-sourced. The main caveat is H-1: the flowering-heat
*kill* gate uses the same 32 C threshold as the graded loss curve, so for corn and small
grains a single 32.1 C day at flowering kills the stand instead of applying the
documented 5-10%/day loss.

## Scope

- Lens: heat at flowering and late-season dryness/shatter. Fertility, irrigation
  hardware, pest control and marketing are out of scope except where the flowering
  date directly changes them.
- Out of scope: farmer home life and succession planning.
- Fixed-seed 365-day operation is the intended use; this audit did not run it.

## Documents

| Stage | Document | Question |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Are GDD progress, predicted flowering and heat/dryness outlook visible? |
| 2 | [stage-2-stage-tracking.md](stage-2-stage-tracking.md) | Do GDD stages reach anthesis so heat ties to the sensitive stage? |
| 3 | [stage-3-planting-steer.md](stage-3-planting-steer.md) | Can planting date shift flowering to dodge heat? |
| 4 | [stage-4-flowering-heat.md](stage-4-flowering-heat.md) | Does a hot day cut grain set, and is extreme heat fatal? |
| 5 | [stage-5-late-dryness-shatter.md](stage-5-late-dryness-shatter.md) | Does late dryness produce a shatter loss before harvest? |
| 6 | [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) | Do heat and shatter reach bushels and revenue? |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Does the year reward dodging anthesis heat and shatter? |
| - | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| - | [verification.md](verification.md) | Evidence basis, what was not run, limits |

## Design context read

`README.md`; `lat.md/crops.md` (Planting timing and weather losses, Yield and
harvest); `lat.md/weather.md` (Climate regimes, Daily weather);
`lat.md/season-workflows.md`; `lat.md/information-programs.md`;
`lat.md/tool-domains.md`; `lat.md/tool-catalog.md`.

## Primary source anchors

- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`,
  `#floweringHeatYieldFactor`, `#floweringHeatFactor`, `#shatterLossFactor`
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`,
  `#floweringHeatMinimumHotDays`, `#FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT`
- `src/farmbench/engine/phenology.ts#stageForGdd`, `#stageForStandGdd`
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`
- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`,
  `#extremeTriggerBasis`, `#aspirationalExtremeIds`
- `src/farmbench/engine/events.ts#heatDomeTriggerBand`,
  `#HEAT_DOME_TRIGGER_TEMP_C`, `#HEAT_DOME_REQUIRED_HOT_DAYS`
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
- `src/farmbench/engine/observe-alerts.ts` (flowering-heat and shatter alerts)

## Finding summary

| Id | Severity | One-line |
|---|---|---|
| H-1 | High | Flowering-heat kill fires at the 32 C loss threshold after one hot day. |
| H-2 | Medium-High | Heat alert needs 2 hot days, after corn is already dead; it suggests irrigation. |
| H-3 | Medium | Declared heat extreme (35 C x 5) is aspirational; live dome is 32 C x 1. |
| H-4 | Medium | Flowering projection is fixed-rate, not weather-driven; planting steer is blind past 7 days. |
| H-5 | Medium | Shatter is a harvest-delay penalty, not standing-crop loss; no delay means no loss. |
| H-6 | Low | `floweringHeatFactor` is a corn-only legacy wrapper with no production caller. |

Details and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
