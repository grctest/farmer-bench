# Verification — corn_rootworm

## Scope and configuration

- Prompt executed in full: `prompts/plan-prompt/pest-01-corn-rootworm.md`.
- Fixed persona seed: `3` (declared only — **runtime was not re-probed**). Ruleset `realism_v1`; standard opening with planted `corn`/`corn_early` under rootworm pressure; 365-day / 1,460-tick horizon.
- Prior report files in this folder were treated as **historical leads**; all current findings were re-derived from current source/docs.

## Design docs read (non-test, directly under `lat.md/`; plus root docs)

`lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/compliance-trade.md`,
`lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md` (referenced via catalog/index), `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, root `README.md`, root `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded;
`plans/` and `deferred/` were not consulted for status.

## Source anchors actually read (current files)

- `src/farmbench/engine/pests.ts`: `PEST_PROFILES` (339–507), `profileForCropState` (517–564),
  `pestGuildForProduct` (572–578), `treatmentProfileForGuild` (586–618), `pestProfileIdsForPressure` (627–661),
  `sclerotiniaDiseasePressure` (669–690), `pestCropValueCentsPerAcre` (701–711), `pestSettledValueFactor` (713–726),
  `pestObservationAlerts` (735–800), `pestSettlementEconomics` (820–847), `pestDegreeDaysForDay` (850–872),
  `leafWetnessHours` (878–903), `diseaseInfectionPressure` (970–1003), `pestDegreeDayPressure` (1007–1025),
  `pestAdvisoryPressure` (1027–1046), `pestTreatmentDecision` (1065–1121), `economicThresholdPressure` (1124–1161),
  `pestDailyGrowth` (1164–1210), `pestLossBand` (1234–1286), `projectResistanceTrajectory` (1294–1329),
  `advancePestPressure` (87–116), accumulator/incident helpers (118–247).
- `src/farmbench/engine/agronomy.ts`: `weedCompletionCharges` (776–841), `fieldPestSuppression` (844–862),
  `pestPressureComponents` (889–990), `fieldPestQuality` (1021–1108), `priorYearSpraysByMode` (531–567),
  `fieldMoaResistance` (623–732), field pass (1630–1755), Night settled-profile stamp (2066–2080),
  Night charge settlement (2213–2231).
- `src/farmbench/engine/crop-completion-harvest.ts`: `sclerotiniaHarvestSettlement` (300–352), `diseasePressure`
  block (1095–1236), settlement profile/value/economics (1348–1398), `harvestToInventory` (1407+).
- `src/farmbench/engine/crop-zones.ts`: `diseaseInfectionPressure` caller (1903–1946), `sprayControlRecently` (1962–1996).
- `src/farmbench/engine/application-constraints.ts`: `resistanceFactorAfterSpray` (1785), `duplicateSprayForField` (1162).
- `src/farmbench/engine/beneficials.ts`: profiles (21–54), active-window (75–84), view (246–275),
  `beneficialFieldFactor` (279–299), `beneficialTargetsCrop` (315–322), `cropRelevantBeneficialSuppression` (331–353),
  `beneficialSuppression` (356–379).
- `src/farmbench/engine/wildlife.ts`: `economicThresholdForSpecies` (318–337), `wildlifeFieldFactor` (504).
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts` (`pestForecastAlerts` 2174–2214), `observe-views.ts`
  (advisory band 3289–3310, alert assembly 5060–5090), `scouting.ts` (`scoutingTruth` 57–97).
- `src/farmbench/engine/tick.ts#runTick` (83–119), `#assertSameSystemSet`, `state/invariants.ts` (pest/resistance/work-order checks),
  `scoring.ts#scoreFarmRun`/`#computeNav`, `finance-night.md` sequencing.
- `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY` 844–905, `TOOL_BY_NAME` 907–917, `providerVisibleTools` 968–970,
  `availableToolsForState` 1054–1088, `exportToolSchemas` 1157+), `registry/field-work.ts` (`spray_field` 367–449,
  `scout_field` 696–838, `release_beneficials` 1724), `registry/field-work-advisory.ts` (full),
  `registry/field-work-resistance.ts#sprayThresholdBlock` (118–229), `registry-work-orders.ts#createSprayWorkOrder`
  (1952–2252), `registry/observability.ts`, `registry/wildlife.ts`.
- Helper caller census across `src/farmbench/**` for all named helpers in prompt §3/§4.

## Not done (explicit)

- **No tests or test commands** (`bun test`, check chain, CI) — operator prohibition.
- **No fixed-seed dispatcher probe** and no live model/LLM provider — no authorization.
- **No source/config/catalog/lat.md modification** — audit wrote only the report markdown files in this folder.
- Committed artifacts (golden/reference JSON) were treated as historical evidence and not re-run.

## Evidence classification summary

- **source-verified**: all stage matrices, caller census, arithmetic on baselines/thresholds, and all 7 findings.
- **committed-artifact**: none relied on for current status.
- **runtime-probed**: none. Stage 10's "Fully functional" is a *static* gate/code assessment and is explicitly labelled as not runtime-confirmed.
- **historical**: prior README/findings/verification in this folder; V-01/V-02/V-04/V-05 recorded resolved per the prompt's current-implementation notes.

## Result

Overall **Partially functional**. Technical support **partially supported** (engine/settlement scaffolding live; CRW-01/02/03 break the entity loop). Economic viability **not established / not verifiable**. Severity: Critical 1, High 2, Medium 2, Low 2 (see `findings-and-fixes.md`).

Key source-derived implications (not runtime claims):
- `profileForCropState` selects weed/disease profiles over `corn_rootworm` on corn because of seeded guild baselines (CRW-01).
- Insecticide treatment is charged at the published 2,600¢/acre but is applied to no settlement channel (CRW-03).
- Rootworm-targeted beneficial releases resolve to multiplier 1 on corn (CRW-02).
- The degree-day band remains advisory-only by design (V-03 / CRW-05).
