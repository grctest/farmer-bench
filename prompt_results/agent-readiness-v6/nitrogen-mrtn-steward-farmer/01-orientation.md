# 1. Orientation

## Scope

`get_field_status` (`*`), `get_soil_status` / `get_soil_report` (`*`), `get_nutrient_status` (`*`) and `get_nitrogen_balance` (`*`): verify soil N/P/K, nitrate versus total N, pH, lime status, mineralization/denitrification and credit-relevant history are distinguishable before choosing a rate.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (`observe`, action `get_field_status`, phase `*`, read) | `observabilityToolEntries`; no prerequisite; provider-visible | pure read of `state.fields` | none | reads `field.soil`, `field.lime`, `field.fieldHistory`, `field.soilTests` | soil N/P/K, pH, organic matter, `limeStatus`, `waterFilledPoreSpace`, `rotationPathogenPressure`, `fieldHistory` slice | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (line 501) | source-verified |
| Exposed | `get_soil_status` (`observe`, action `get_soil_report`, phase `*`, read) | alias entry in `observabilityToolEntries` | delegates to `get_soil_report` | none | n/a | same soil-test report | none | `observability.ts` line 2448 | source-verified |
| Exposed | `get_soil_report` (`observe`, action `get_soil_report`, phase `*`, read) | `observeToolEntries` order 20 | reads `field.soilTests`, pending vs completed tests | none | `soilTestResultAvailable` gates completed results | soil-test history, pending tests, texture prior | none | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 976) | source-verified |
| Exposed | `get_nutrient_status` (`observe`, action `get_nutrient_status`, phase `*`, readOnly) | `observabilityToolEntries` order ~1.9 | reads `field.soil`, computes `nutrientUptakeProfile`/`nutrientSufficiencyBand` | none | none | N/P/K pools, pH, lime status, sufficiency rows, `nitrogenRecommendationLbAc`, enabling `fertilise_field` | none | `observability.ts` line 2726 | source-verified |
| Exposed | `get_nitrogen_balance` (`observe`, action `get_nitrogen_balance`, phase `*`, readOnly) | `observabilityToolEntries` order 1.94 | reads `soil.nitrateNitrogenKgHa`, runs `dailyDenitrificationLossKgHa`, `dailyNitrogenMineralizationKgHa`, `nitrateLeachingKgHa` | none | reads `soil.nitrogenProcessLedger` | nitrate pool vs total N, WFPS, mineralization, denitrification, leaching, `anaerobicGateOpen`, process events | none | `observability.ts` line 2816; `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa`, `#dailyDenitrificationLossKgHa`, `#nitrateLeachingKgHa` | source-verified |
| Reachable | all four reads | phase `*`, no domain prerequisite; `availableToolsForState` admits them unconditionally | — | — | — | — | — | `src/farmbench/tools/registry.ts#availableToolsForState` (line 1090) | source-verified |
| Executed | dispatcher pipeline | `normalizeToolArgKeys` → `validateToolArgs` → `invokeToolCore` | read-only handlers | — | — | `toolStatusForCode` `ok` | — | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | nitrate vs total N distinguished | `get_field_status` publishes `soil.nitrogenKgHa`; `get_nitrogen_balance` publishes `soilNitrateKgHa` from `nitrateNitrogenKgHa` | — | — | `nitrateNitrogenKgHa` is a required `SoilState` field | the reads agree on the shared `field.soil` object | — | `src/farmbench/engine/soil.ts#createSoil`; `observability.ts` lines 620–628, 2826–2835 | source-verified |
| Recoverable | pending/undated tests | `get_soil_report` and `get_field_status` filter with `soilTestResultAvailable`; `get_field_status` surfaces pending precision-grid tests | — | — | a pending soil test does not settle nitrate credit until `availableAt` | explicit pending flag | — | `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` (line 446) | source-verified |

## Trace

- **Discovery.** All four orientation reads are phase-`*`, no prerequisite and provider-visible, so a nitrogen-steward agent can ground itself before choosing a rate. `get_nutrient_status` names `fertilise_field` as its enabling tool; `get_nitrogen_balance` names `get_nutrient_status`.
- **Nitrate versus total N.** `get_field_status` publishes the total mineral pool (`soil.nitrogenKgHa`), not nitrate separately. Nitrate is the `nitrateNitrogenKgHa` slice and is surfaced by `get_nitrogen_balance` (`soilNitrateKgHa`), alongside WFPS, today's mineralization/denitrification/leaching estimates and the season `nitrogenProcessLedger`. `get_field_status` additionally publishes `organicMatterPct` (the organic-matter credit input) and the last four `fieldHistory` seasons (the rotation previous-crop input).
- **pH, lime and sufficiency.** `get_field_status` and `get_nutrient_status` publish soil pH and `limeStatus`; `get_nutrient_status` converts the persisted uptake profile into N/P/K sufficiency bands and reports the catalog N reference.
- **Credit-relevant history.** `get_soil_report` lists pending and completed soil tests (only `soilTestResultAvailable` tests are readable), the raw input to `soilTestNitrateCredit`; manure credit inputs are read from `extendedSystems.compliance.manureApplicationRecords` in the guidance path, not here.

## Stage verdict

**Fully functional** (source-verified).

- Exposed / Reachable / Executed: yes for all four reads; no hidden state and no caller-forged values.
- Effective / Observable / Recoverable: nitrate-vs-total-N, fluxes, pH, lime status, pending-vs-completed tests and rotation history are all distinguishable; no world mutation.

