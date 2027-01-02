# Verification — dry bean sclerotinia

Re-derived from current source on **2026-12-29**. Fixed experiment record: seed `1` (plus `2` and `3` for phenology arithmetic), standard ruleset, default sandbox scenario, 365-day horizon. **No dispatcher probe, no `bun test`, no check chain, and no model provider were run** (no operator authorization for a probe). All claims below are `source-verified` or `source-derived arithmetic`.

## Source anchors

| Anchor | File present | Symbol present | Exported | Production caller(s) |
|---|---|---|---|---|
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | yes | yes | `profileForCropState`, `crop-zones.ts`, `crop-completion-harvest.ts`, `observe-alerts.ts` |
| `src/farmbench/engine/pests.ts#pestDegreeDaysForDay` | yes | yes | yes | `field-work-advisory.ts`, `pests.ts` |
| `src/farmbench/engine/pests.ts#leafWetnessHours` | yes | yes | yes | `crop-zones.ts:2065`, `observe-alerts.ts:2467`, `field-work-advisory.ts:145` |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | yes | yes | `crop-zones.ts:2086`, `pestDegreeDayPressure` |
| `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes | yes | `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `observe-views.ts:5043`, `observe-alerts.ts:1673` |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | yes | `agronomy.ts:966` |
| `src/farmbench/engine/pests.ts#pestDegreeDayPressure` | yes | yes | yes | `field-work-advisory.ts:240`, `observe-alerts.ts:2499`, `observe-views.ts:4611` (advisory only) |
| `src/farmbench/engine/pests.ts#pestDailyGrowth` | yes | yes | yes | **none** (SCL-08) |
| `src/farmbench/engine/pests.ts#pestLossBand` | yes | yes | yes | `pestSettlementEconomics`, `pestTreatmentDecision`, `observe-views.ts:4615` |
| `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | yes | yes | yes | `observability.ts:3031` (advisory) |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | yes | yes | yes | `field-work-advisory.ts:184`, `info-economy.ts:825`, `observe-alerts.ts:4620`, `pestObservationAlerts` |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | yes | `pestTreatmentDecision`, `wildlife.ts` (`economicThresholdForSpecies`) |
| `src/farmbench/engine/pests.ts#pestSettlementEconomics` | yes | yes | yes | `crop-completion-harvest.ts:1477` |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | yes | yes | `observe-views.ts:7640` |
| `src/farmbench/engine/agronomy.ts#advancePestPressure` call site | yes | n/a | n/a | `agronomy.ts:966` |
| `src/farmbench/engine/crop-zones.ts#cropWeatherStress` | yes | yes | yes | `agronomy.ts:1647` |
| `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | yes | yes | yes | `crop-completion-harvest.ts:1283`, `crop-zone-commit.ts:620` |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | `agronomy.ts`, `spatial-nutrients-spray-health.ts:872` |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | yes | `cropRelevantBeneficialSuppression` -> `agronomy.ts:870` |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | `agronomy.ts:882` |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | `agronomy.ts:1777`, `2275` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | dispatcher / runner |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation consumers |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | scoring callers |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `tick.ts:122`, `dispatcher.ts:1660`, `facade.ts` |

## lat.md references resolved

| Reference | Present | Used for |
|---|---|---|
| `lat.md/precision-agronomy.md` | yes | profile mechanics, advisory-only split, beneficial drift (SCL-09) |
| `lat.md/crops.md` | yes | yield and harvest context |
| `lat.md/weather.md` | yes | leaf wetness / GDD drivers |
| `lat.md/compliance-trade.md` | yes | label/PHI gates, sprayer hygiene |
| `lat.md/enterprise-economics.md` | yes | treatment cost context |
| `lat.md/scoring.md` | yes | scoring context |
| `lat.md/finance-night.md` | yes | Night settlement context |
| `lat.md/tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` | yes | current tool surface |

## Source-derived arithmetic (reproducible with `bun -e`)

Warm-season dry bean is day-neutral, so `quarterlyCropGdd` receives no solar modifier (`agronomy.ts:1412-1420`). Over a fixed seed the available GDD is:

```
bun -e "
import { dailyWeather } from './src/farmbench/engine/weather.ts';
import { gddForDay } from './src/farmbench/engine/phenology.ts';
for (const seed of ['1','2','3']) {
  let s=0; for (let d=135; d<=365; d++) { const w=dailyWeather(seed,d); s+=gddForDay(10,w.tMinC,w.tMaxC,30); }
  console.log(seed, Math.round(s));
}"
```

Observed: seed 1 = 1,060; seed 2 = 1,038; seed 3 = 1,063. The mature threshold is `0.95 * 1100 = 1045`. Only May 15–16 plantings reach it (seeds 1, 3); seed 2 never does. This is an inference from exported pure helpers, not a dispatcher run (SCL-01).

## What was not verified at runtime

- No dispatcher sequence (`plant` -> `scout_field` -> `spray_field` -> `harvest_field` -> sale) was executed; the reachability and settlement claims are read off the source.
- No economic NAV or repeat-year run was executed; the profit figures are arithmetic from the published catalog and profile values.
- The committed reference-year baselines were not consulted as current-status evidence.

## Summary

- Source anchors checked: 25; missing: 0.
- lat.md references checked: 10; missing: 0.
- Dead helpers found: 1 (`pestDailyGrowth`).
- Findings: 3 High, 4 Medium, 5 Low (see `findings-and-fixes.md`).

## Tool plumbing trace (source-verified)

1. `TOOL_REGISTRY` (`src/farmbench/tools/registry/*.ts` via `src/farmbench/tools/index.ts`) has exactly one entry each for `get_field_status`, `get_spray_stop_status`, `scout_field`, `scout_field_visit`, `spray_field`, `harvest_field`, `release_beneficials`; no duplicate name shadowing.
2. `providerVisibleTools` / `exportToolSchemas` filter `isAgentAdmitted` (no placeholder and no `agentSafe === false`) and alias names; all seven are admitted.
3. `availableToolsForState` applies phase, `available(state)`, domain prerequisite and the livestock-only exclusion. None of the seven sets an extra `available` predicate for dry bean; phases are `*` for the read/scout tools and `M/A/E` for `spray_field` / `harvest_field` / `release_beneficials`.
4. `validateToolArgs` / `normalizeToolArgKeys` apply `TOOL_ARG_ALIASES` (for example `field_id` -> `fieldId`) before `invokeTool`; handlers re-read both spellings with `stringArgAny`.
5. `invokeTool` routes to the handler, which returns a new `FarmState` (success) or the identical `FarmState` plus a code (rejection); the dispatcher performs one `assertStateInvariants` on the result (`dispatcher.ts:1660`).

---

# Post-remediation verification

Commands run after implementing SCL-01 through SCL-12 (scoped only; no full-suite, golden regeneration or reference-year sweep was executed).

| Command | Result | Notes |
|---|---|---|
| `bun test tests/unit/entity-readiness/pests-dry-bean-sclerotinia-impl.test.ts` | 16 pass / 0 fail | New regression suite covering SCL-01..SCL-12 |
| `bun test tests/unit/entity-readiness/crops-dry-bean.test.ts` | 31 pass / 0 fail | Existing dry-bean acceptance suite unaffected |
| `bun test tests/unit/engine/finaleng-pest-economics.test.ts` | 5 pass / 0 fail | Pest profile/settlement authority unaffected |
| `bun test tests/unit/final-pest-economy.test.ts` | 8 pass / 0 fail | Pest settlement and scouting gate unaffected |
| `bun test tests/unit/engine/pest-advisory-pressure.test.ts` | 3 pass / 0 fail | Advisory pressure basis unaffected |
| `bun test tests/unit/engine/crop-protection-harvest-settlement.test.ts` | 16 pass / 0 fail | Harvest settlement helpers unaffected |
| `bun test tests/unit/engine/treatment-cost-authority.test.ts` | 7 pass / 0 fail | Treatment charge authority unaffected |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts -t "sclerotinia protects"` | 1 pass / 0 fail | Stale SCL-05 expectation (0.6) replaced with capped 0.85 |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 7 pass / 3 fail | Remaining 3 failures pre-exist in the shared tree (ungrouped whole-field vs zoned dry-bean value-factor mismatch; bee-hazard ratio 0.94 vs 0.88) |
| `bun test tests/unit/engine/pests.test.ts` | 16 pass / 1 fail | Pre-existing concurrent-worker failure: shared profile now includes `canola`, stale host-list expectation |
| `bun test tests/crop-harvest-quality.test.ts` | 6 pass / 1 fail | Unrelated shared-tree winter-wheat harvest-window failure |
| `bunx biome check <touched files>` | no new errors | Diagnostics reported are pre-existing concurrent-worker edits in the same files |
| `bunx lat check` | pre-existing errors only (332) | No error attributable to the `lat.md/crops.md` update |
| `bun run types` | timeout (~2 min) | Environment-limited in this busy shared tree; not completed |

## Post-remediation source anchors

| Change | File / symbol |
|---|---|
| Dry-bean maturity recalibration (SCL-01) | `src/farmbench/catalog/data/crops/dry_bean.json` `gdd.to_maturity_c_days` = 800; `src/farmbench/catalog/data/realism/calibration.json` `zone-gdd-targets-c-days` |
| Application-quality protectant efficacy (SCL-02) | `src/farmbench/engine/crop-completion-harvest.ts#HarvestSprayRecord`, `#completedHarvestSprays`, `#sclerotiniaHarvestSettlement` |
| Zoned infection fold (SCL-03) | `src/farmbench/engine/agronomy.ts` zoned branch (`zoneSettledPressure`, `zonePest` disease factor) |
| Scouting pressure consistency (SCL-04) | `src/farmbench/engine/pests.ts#pestScoutingAccumulatedPressure`; `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`; `src/farmbench/tools/registry/field-work.ts` |
| Loss-cap timing grade (SCL-05) | `src/farmbench/engine/crop-quality.ts#sclerotiniaTimingGrade` |
| Forecast accumulated GDD (SCL-06) | `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`; `src/farmbench/tools/registry/field-work-advisory.ts` |
| Harvest explain disease limiter (SCL-07) | `src/farmbench/engine/observe-views.ts#harvestExplainView` |
| Advisory daily growth (SCL-08) | `src/farmbench/tools/registry/field-work-advisory.ts` (`advisoryDailyGrowth`) |
| Doc accuracy (SCL-09) | `lat.md/precision-agronomy.md` |
| Per-crop spray window (SCL-10) | `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` |
| Mode-aware zoned resistance (SCL-11) | `src/farmbench/engine/spatial-nutrients-spray-health.ts#applySprayToZones`; `src/farmbench/engine/crop-zone-commit.ts` |
| `scout_field` description (SCL-12) | `src/farmbench/tools/registry/field-work.ts` |

