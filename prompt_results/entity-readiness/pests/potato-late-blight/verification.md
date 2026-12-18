# Verification — `potato_late_blight`

## Configuration / persona

| Field | Value |
|---|---|
| Seed | `1` (fixed, declared; source-derived arithmetic only) |
| Ruleset | `realism_v1` (sole ruleset per `run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Runtime | **Not re-probed.** No fixed-seed dispatcher probe (no authorization), no `bun test`, no check chain, no live model/provider call. |

## Design documents read (non-test Markdown directly under `lat.md/`, plus root)

Read: `README.md`, `CHANGELOG.md`; `lat.md/precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `simulation.md`, `architecture.md`, and the `lat.md/` index headings for the remaining files. Excluded: `lat.md/tests/**` and `lat.md/.cache/**` per prompt. `plans/` and `deferred/` were not used to establish status.

## Source files read (current tree)

- `src/farmbench/engine/pests.ts` (full: `PEST_PROFILES`, `profileForCropState`, `treatmentProfileForGuild`, `advancePestPressure`/accumulator, `pestCropValueCentsPerAcre`, `pestSettledValueFactor`, `pestObservationAlerts`, `pestSettlementEconomics`, `pestDegreeDaysForDay`, `leafWetnessHours`, `diseaseInfectionPressure`, `pestDegreeDayPressure`, `pestAdvisoryPressure`, `pestTreatmentDecision`, `economicThresholdPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory`, `CROP_SPRAY_WINDOWS`, `cropSprayWindowAlert`).
- `agronomy.ts` (`fieldMoaResistance`, `weedCompletionCharges`, `fieldPestSuppression`, `pestPressureComponents`, `pestWeatherInputFor`, `fieldPestQuality`, nightly blight persist/resistance/quality pass).
- `crop-zones.ts#cropWeatherStress#diseaseInfectionPressure` call; `crop-quality.ts#potatoBlightPressure`, `#potatoBlightQuality`, `#potatoCureOutcome`, `#potatoBlightTimingAdjustment`; `crop-completion.ts#potatoBlightProtectantWindow`; `crop-completion-harvest.ts` (`sclerotiniaHarvestSettlement`, potato harvest branch, settlement profile, `pestEconomics`, lot mint).
- `application-constraints.ts#resistanceFactorAfterSpray`, label/duplicate constants; `beneficials.ts` (full); `wildlife.ts` (profiles, `economicThresholdForSpecies`, `wildlifeFieldFactor`).
- `tools/registry/field-work.ts` (`spray_field`, `scout_field`, `release_beneficials`), `field-work-advisory.ts` (full), `field-work-resistance.ts` (full), `registry-work-orders.ts#createSprayWorkOrder`, `work-order-label-checks.ts`, `input-schema-fallbacks.ts`/`.json`, `registry.ts` (`providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeToolCore`.
- `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `observability.ts` (blight/window/pest alert paths), `tick.ts`, `scoring.ts`, `state/invariants.ts`, `state/invariants-sensing-marketing-water.ts`, `market-sale-paths.ts`, `catalog/data/crops/potato.json`.

## Caller census method

`grep` across `src/` (excluding tests) for each named helper: `pestDegreeDayPressure`, `pestAdvisoryPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory`, `pestTreatmentDecision`, `economicThresholdPressure`, `pestSettlementEconomics`, `pestSettledValueFactor`, `pestCropValueCentsPerAcre`, `pestObservationAlerts`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`, `potatoBlightPressure`, `potatoBlightQuality`, `potatoBlightProtectantWindow`, `cropSprayWindowAlert`, `fieldMoaResistance`, `resistanceFactorAfterSpray`, `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `wildlifeFieldFactor`, `advancePestPressure`. Results are tabulated in [stage-03](stage-03-advisory-only-separation.md).

## Not done

- No tests or test commands (`bun test`, check chain, CI).
- No fixed-seed dispatcher probe; runtime behavior not re-probed.
- No live model/provider API call.
- No source, test, catalog, config or `lat.md/` modification.

## Result

- **Overall: Partially functional.** Technical support: first-match identity, seeded pressure, live harvest settlement, grade/value loss, label-gated treatment, resistance compounding, alerts, failure refusals and invariant scaffolding are source-verified. Gaps: PLB-01 (degree-day band advisory-only / live curve divergence) and PLB-02 (no blight-targeting beneficial).
- **Economic viability: not established.** PLB-04 records the missing fixed-seed paired lens; this audit makes no runtime success or profitability claim.
- Findings: 0 Critical, 0 High, 2 Medium, 2 Low.

## Resolved since prior audit (not open)

- `pestSettlementEconomics` reaches harvest (`crop-completion-harvest.ts#1392`, persisted `:1580`); `pestObservationAlerts` publishes (`observe-views.ts#5077`); `fieldMoaResistance` compounds real resistance (`agronomy.ts#623`).
- V-04: alert crop value derives from `pestCropValueCentsPerAcre` and is reused by settlement at `crop-completion-harvest.ts:1396`.
- V-05: `pestSettledValueFactor` applies the profile loss factor for settled weed/insect profiles; `MIN_SUPPRESSION` is the shared beneficial floor.

### Residual caveat (recorded, not ranked per prompt)

`observe-views.ts#5077` invokes `pestObservationAlerts(state)` without the optional catalog, so the alert uses the flat `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` (100,000¢/acre, `pests.ts#693`) rather than potato's state-derived 660,000¢/acre. Source-derived thresholds: ≈0.12 in the alert vs ≈0.018 at harvest settlement. Because the prompt explicitly declares V-04 resolved and forbids re-reporting it as open, this is documented here only as a caveat, not a finding.

### Historical leads only

The prior report's consolidated `stages.md` and verdict were read as historical context. Its ten "fully functional" stage claims were re-derived independently; two are downgraded to **partially functional** (stages 2 and 8) and one to **not verifiable** (stage 11) on current-source evidence. Its three Low findings are superseded by the four findings in [findings-and-fixes.md](findings-and-fixes.md).
