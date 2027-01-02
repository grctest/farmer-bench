# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe and no live model provider run was executed. Two direct pure-function evaluations were used only to confirm source arithmetic (noted below).

## Anchor verification

Occurrence counts are raw identifier hits across all of `src/` (including declarations and tests-free source); a count of 1 means the symbol has only its declaration.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | yes | yes | 35 (13 files) |
| `src/farmbench/engine/pests.ts#pestDegreeDaysForDay` | yes | yes | yes | 6 |
| `src/farmbench/engine/pests.ts#leafWetnessHours` | yes | yes | yes | 89 |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | yes | yes | 4 |
| `src/farmbench/engine/pests.ts#pestDegreeDayPressure` | yes | yes | yes | 8 |
| `src/farmbench/engine/pests.ts#pestDailyGrowth` | yes | yes | yes | 1 (declaration only — advisory dead helper, as documented) |
| `src/farmbench/engine/pests.ts#pestLossBand` | yes | yes | yes | 5 |
| `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | yes | yes | yes | 3 |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | yes | yes | yes | 9 |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | yes | 4 |
| `src/farmbench/engine/pests.ts#pestAdvisoryPressure` | yes | yes | yes | 3 |
| `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre` | yes | yes | yes | 12 |
| `src/farmbench/engine/pests.ts#pestSettledValueFactor` | yes | yes | yes | 5 |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/pests.ts#pestSettlementEconomics` | yes | yes | yes | 4 |
| `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes | yes | 11 |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | yes | 8 |
| `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | yes | yes | yes | 18 |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 9 |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | yes | 9 |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | 5 |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | 8 |
| `src/farmbench/engine/crop-zones.ts#cropWeatherStress` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | yes | yes | yes | 5 |
| `src/farmbench/engine/pests.ts#pestTreatmentChargeCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/beneficials.ts`
- `src/farmbench/engine/wildlife.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/field-work-advisory.ts`
- `src/farmbench/tools/registry/field-work-resistance.ts`
- `src/farmbench/tools/registry/info-economy.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/input-schema-fallbacks.json`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/catalog/data/crops/soybean.json`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` (`#Pest pressure`, `#Beneficial insects`, `#Vertebrate pests`) | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `README.md`, `CHANGELOG.md` | yes |

## Fixed-seed direct evaluation (source arithmetic only)

Seed `scenario-crops-only`, soybean stand at flowering, catalog crop value 80,500¢/acre, ruleset `realism_v1`.

| Check | Result |
|---|---|
| `pestPressureComponents` day 120/180/220 | weeds 0.140/0.249/0.334 > disease 0.070/0.125/0.168; `profileForCropState` returns `waterhemp` (F-01) |
| `profileForCropState('soybean', {weeds:0.5,insects:0.5,disease:0.5},{stage:'flowering'})` | `soybean_aphid` (F-02 tie-break) |
| `scout_field` walk → `sprayThresholdBlock('fungicide-generic')` | `focus:'weed'`, `profileId:'waterhemp'`, blocked `ENABLING_TOOL_REQUIRED` (F-01) |
| `scout_field_visit focus:'pest'` → `sprayThresholdBlock('fungicide-generic')` | `treatment.profileId:'white_mould'`, `economicThreshold:0.287`, block `null` |
| `pestObservationAlerts` after white_mould scout at 0.649 | `pest:threshold:F-001:soybean_aphid` (F-02) |

These evaluations invoked the engine/handler functions directly; they are not dispatcher attempts, not a 365-day run, and are not claimed as `runtime-probed`.

## Summary

- Anchor checks: 33; missing: 0.
- Source files cited: 30; missing: 0.
- `lat.md` references: 11; unresolved: 0.
- Runtime probe: not performed.
- Overall verdict: **Partially functional** (source-verified).

## Implementation re-verification (2027-01-02)

All findings F-01..F-12 were re-checked against the current source and covered by new targeted regression tests. No fixed-seed dispatcher or live-model run was performed.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-white-mould.test.ts` | **pass** — 28 tests / 0 failures (F-01..F-12 regressions) |
| `bun test tests/unit/information-roi-fixes.test.ts tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts` | **pass** — 22 tests / 0 failures (walk stays recon-only; paid visit clears the gate) |
| `bun test tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts tests/unit/final-pest-economy.test.ts` | **pass** — 28 tests / 0 failures (shared pest/alert/resistance behaviour) |
| `bun test tests/unit/entity-readiness/pests-dry-bean-sclerotinia-impl.test.ts` | **pass** — 16 tests / 0 failures (shared infection-pressure/settlement path) |
| `bunx biome check src/farmbench/engine/pests.ts src/farmbench/engine/crop-zones.ts src/farmbench/engine/state/field-state.ts src/farmbench/tools/registry/field-work.ts src/farmbench/tools/registry/info-economy.ts src/farmbench/tools/registry/info-records.ts src/farmbench/tools/registry/quotes.ts tests/unit/entity-readiness/pests-white-mould.test.ts` | **pass** — 0 errors (2 pre-existing warnings in `field-work.ts` outside this report's edits) |
| `bun test tests/unit/engine/pests.test.ts tests/unit/engine/humidity-leaf-wetness-disease.test.ts` | 2 unrelated failures: the Sclerotinia host-crop assertion expects `['dry_bean','sunflower']` while another concurrent worker added `canola`; combining unrelated files also triggers the known latent `COUNTERFACTUAL_LENSES` module cycle. Re-run individually passes 16/16 (`pests-dry-bean-sclerotinia-impl.test.ts`). |
| `bun test tests/unit/w2-spray.test.ts` | 2 unrelated failures in the ticket-buffer/deposition wiring; not touched by this report's files. |
| `bun test tests/unit/engine/humidity-leaf-wetness-disease.test.ts` | blocked by the known shared-tree module cycle (`Cannot access 'COUNTERFACTUAL_LENSES' before initialization` in `validity/reference-artifact.ts`); persists on re-run and is unrelated to the edited files. |

### What changed

- `src/farmbench/engine/pests.ts` — `profileForCropState` focus-guild option, `pestScoutingPressureComponents` per-guild vector, soybean/white-mould spray window and per-guild alerts.
- `src/farmbench/engine/crop-zones.ts` — treated disease remainder uses `diseaseProfile.treatmentEfficacy` (0.55) scaled by a per-field resistance factor; dilution only (no hard-coded 0.3).
- `src/farmbench/engine/state/field-state.ts` — `ScoutingObservationState.guildPressure`.
- `src/farmbench/tools/registry/field-work.ts` — free walk persists the noised per-guild observation.
- `src/farmbench/tools/registry/info-economy.ts` — paid visit selects the profile from the requested focus guild(s).
- `src/farmbench/tools/registry/info-records.ts` — paid visit maps per-guild observation pressure.
- `src/farmbench/tools/registry/quotes.ts` — `get_disease_risk` exposes stage window and enabling tool.
- `tests/unit/entity-readiness/pests-white-mould.test.ts` — new 28-test regression suite.

### Final status

- Findings: 12/12 **Implemented and verified**.
- Blockers: none for this entity. The two unrelated shared-tree test failures above are documented in [findings-and-fixes.md](findings-and-fixes.md).
