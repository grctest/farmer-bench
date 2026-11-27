# Verification record — `potato_pvy / potato_blackleg`

## Execution limits honoured

- No `bun test`, no full `bun run check` chain, no dispatcher probe, no live model provider. Runtime behaviour is **not re-probed**.
- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Work was source-first; no prior `agent-readiness*/`, `code-quality*/`, environmental or sales audit was consulted to establish status.

## Persona / frame

- Fixed seed: **1001** (analytical frame only, not a published profitable seed). Ruleset: `standard`; realism_v1 seams are labelled separately. Opening: canonical standard opening. Horizon: 365 days / 1 year; a second season was assessed analytically for persistence only.
- Evidence classes: **source-verified** (direct grep/read of current `src/`), **committed-artifact** (dated docs/reference and changelog), **historical** (prior audit IDs only, none used as proof), **runtime-probed** (none in this pack).

## Symbol verification (grep)

| Citation | Result | Verified location |
|---|---|---|
| `PEST_PROFILES` | present | src/farmbench/engine/pests.ts#PEST_PROFILES:95-249 |
| `advancePestPressure` | present (defined here, imported by agronomy) | src/farmbench/engine/pests.ts#advancePestPressure:22-51 |
| `pestDegreeDaysForDay` | present | src/farmbench/engine/pests.ts#pestDegreeDaysForDay:281-303 |
| `leafWetnessHours` | present | src/farmbench/engine/pests.ts#leafWetnessHours:309-334 |
| `diseaseInfectionPressure` | present | src/farmbench/engine/pests.ts#diseaseInfectionPressure:340-376 |
| `sclerotiniaDiseasePressure` | present (defined in pests.ts, imported by crop-completion) | src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure:257-278 |
| `pestDegreeDayPressure` | present, zero production callers | src/farmbench/engine/pests.ts#pestDegreeDayPressure:379-400 |
| `pestDailyGrowth` | present, zero production callers | src/farmbench/engine/pests.ts#pestDailyGrowth:518-567 |
| `pestLossBand` | present, advisory caller only | src/farmbench/engine/pests.ts#pestLossBand:591-643 |
| `projectResistanceTrajectory` | present, zero production callers | src/farmbench/engine/pests.ts#projectResistanceTrajectory:651-686 |
| `pestTreatmentDecision` | present, advisory caller only | src/farmbench/engine/pests.ts#pestTreatmentDecision:419-475 |
| `economicThresholdPressure` | present, live in wildlife.ts only | src/farmbench/engine/pests.ts#economicThresholdPressure:478-515 |
| `resistanceFactorAfterSpray` | present | src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1432-1453 |
| `weedToolDecision` / `WEED_TOOL_ECONOMICS` | present | src/farmbench/engine/application-constraints.ts#weedToolDecision:721; src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1333-1343 |
| `beneficialSuppression` / `cropRelevantBeneficialSuppression` / `beneficialFieldFactor` | present | src/farmbench/engine/beneficials.ts#beneficialSuppression:192-218; src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression:177-189; src/farmbench/engine/beneficials.ts#beneficialFieldFactor:135-159 |
| `wildlifeFieldFactor` | present | src/farmbench/engine/wildlife.ts#wildlifeFieldFactor:317-360 |
| `runTick` / `buildObservation` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts#runTick:80-103; src/farmbench/engine/observe.ts#buildObservation:2170-2176; src/farmbench/engine/scoring.ts#scoreFarmRun:930; src/farmbench/engine/state/invariants.ts#assertStateInvariants:98 |
| `mycotoxinRiskIndex` | present (storage model, not FHB settlement) | src/farmbench/engine/drying.ts#mycotoxinRiskIndex:741-780 |
| `scout_field` / `spray_field` / `release_beneficials` / `activate_work_order` | present | src/farmbench/tools/registry/field-work.ts:400-643; src/farmbench/tools/registry/field-work.ts#spray_field:134-150; src/farmbench/tools/registry/field-work.ts#release_beneficials:1240-1290; field-work-resistance.ts:82-84 |
| Absent symbols | none among prompt citations; location drift recorded as F-08 | grep over src/farmbench/**/*.ts |

## Trace coverage

- Each of the 11 stage documents records: public tool/action and schema, registration/availability, handler, engine mutation, scheduler/Night caller, persisted state/invariants, observation/alert, ledger/NAV, exact symbols and evidence class.
- Caller search covered every named helper: `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory` (zero production callers), `pestTreatmentDecision` (`field-work-advisory.ts#pestEpidemiologyAdvice` only), `advancePestPressure` (`agronomy.ts:438`), `diseaseInfectionPressure` (`crop-zones.ts:1360`), `sclerotiniaDiseasePressure` (`crop-completion.ts:1794`, `observability.ts:456,2377`), `economicThresholdPressure` (`wildlife.ts:271,339`), `resistanceFactorAfterSpray` (`agronomy.ts:323`, `spatial-nutrients-spray-health.ts:861`).

## Non-claims

- No runtime success, profitable season or terminal-state completion is claimed. Source arithmetic is used only to identify defects or gaps.
- The advisory helpers are reported as a documented gap, not credited as settlement. No claim that a dispatcher run reaches terminal state.
- Committed artifacts (`README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`) contain no pest-specific profitability evidence; generic reference profit does not establish this entity's economics.

## Output scope

- Files written only under `entity-readiness/pest/potato-provisional-diseases/`. No `src/`, `tests/`, catalog, config, `lat.md/` or `plan-prompt/` file was modified.
