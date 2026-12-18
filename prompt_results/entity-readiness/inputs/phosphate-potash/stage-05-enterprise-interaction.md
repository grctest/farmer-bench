# Stage 5 — Interaction with the enterprise (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: partially functional.** The whole-field effect chain reaches yield,
quality, harvest lots and NAV from persisted soil truth; dependent reads consume
persisted pools rather than the caller's claimed application. The zoned path
still has an un-rolled-up P/K pool (PK-12) and unposted expense (PK-11). All
claims are **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | `fertilise_field`/`variable_rate_apply` booking tools; `get_nutrient_status`, `get_field_status`, `get_inventory`, `get_observation` dependent reads. | source-verified |
| Reachable (R) | pass | A P/K order requires a real field and crop/prescription state; a standing crop is needed for uptake (`agronomy.ts:1431-1442` uses `field.cropStand !== undefined ? applyCropNutrientUptake(...) : nutrientQuality: 1`). | source-verified |
| Executed (X) | pass | Per-tick agronomy calls `#applyCropNutrientUptake` with the persisted stand and soil; harvest completion calls `#settleCropNutrientsAtHarvest` (`crop-completion-harvest.ts:830`). | source-verified |
| Effective (F) | pass | `nutrientQuality` (Liebig min × burn × fruit-set × pH) enters `dailyQualityProduct` at `agronomy.ts:2017-2019`; cumulative quality prices biological yield at harvest (`lat.md/crops.md#Yield and harvest`, `engine/yield.ts#biologicalYield`). Harvest export is capped by the available soil pool (`crop-nutrients.ts:369-382`). | source-verified |
| Observable (O) | partial | `get_nutrient_status` returns persisted P/K pools and sufficiency bands; `scouting` and `fieldDecisionProjection` read the same pools. Zoned P/K is not in the field-level read (PK-12). | source-verified |
| Settled/durable (S) | partial | Whole-field P/K expense and inventory posting once; NAV `environmentalQualityBreakdown` prices soil N/P/K (`scoring.ts:569, 593, 600`). Zoned expense gap (PK-11). | source-verified |
| Repeatable (P) | pass | Stand uptake and harvest export are functions of persisted pools; a second season reads the carried pools and capped export. | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | Booking: `fertilise_field` (183 declared keys), `variable_rate_apply` (179), `start_work_order` operation `fertilize`. Reads: `get_nutrient_status`, `get_field_status`, `get_observation`, `get_inventory`. |
| Registration / availability predicate | `fieldWorkToolEntries` 16/16.6; `observabilityToolEntries` 1.5/1.93; `observeToolEntries` 0/421. All provider-visible, single registrations, phase `'*'` for reads. |
| Handler | `registry-work-orders.ts#createFertilizerWorkOrder` validates product against catalog and `isFertilizerProductId` (1389-1414); rate can come from a persisted prescription (`prescriptionRatePerAcre`, 1439-1450) rather than the caller, so a claimed rate cannot invent delivered nutrients. |
| Engine mutation | P/K pools via `#applyNutrients`; crop stand `soilNutrientUptakeKgHa`; daily `nutrientQuality`; harvest `exportedKgHa`/`returnedKgHa`; ledger expense; NAV soil bucket. |
| Scheduler/Night caller | `engine/agronomy.ts#createAgronomySystem` per-tick pass (1431-1442, 2017-2019); `engine/crop-completion-harvest.ts` settlement (830); `engine/tick.ts` order `scheduler → agronomy → markets → finance → scoring → observation` (26-43). |
| Persisted state and invariants | `field.soil`, `field.zoneSoils`, `stand.soilNutrientUptakeKgHa`, `stand.growthGdd`, `state.inventory`, `state.ledger`; `assertStateInvariants` checks soil (`state/invariants.ts:683-685`), quality-ledger and sensitivities sums (1098-1110, 1225), reservation bounds (1054-1059), ledger balance/cash (1232-1236). |
| Observation / alert | `buildObservation` and `fieldDecisionProjection` project persisted pools; `get_nutrient_status` exposes `sufficiency.limitingNutrient` and `enablingTool: 'fertilise_field'` (`observability.ts:2618-2648`); no caller-supplied P/K claim enters those reads. |
| Ledger/NAV settlement | `scoring.ts#computeNav` inventories lots (771-772, 892, 951); `#environmentalQualityBreakdown` adds signed soil-N/P/K value (569-600); forced-liquidation haircut applies to inventory (1055). |
| Exact source symbols | `engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`; `engine/nutrient-demand.ts#cropPotentialNutrientUptakeKgHa` (415), `#cropNutrientRemovalKgHa` (478); `engine/agronomy.ts:1431-1442, 2017-2019`; `engine/scoring.ts#environmentalQualityBreakdown`, `#computeNav`. |
| Evidence class | source-verified |

## Enterprise cross-checks requested by the prompt

- **Seed/variety choice is distinct from nutrient strategy.** `src/farmbench/engine/varieties.ts#varietiesForCrop` (190) and `#rankVarieties` (198) rank by GDD maturity shortfall × frost risk and do not read fertilizer product ids. `#rankVarietiesCanonical` (279) merges catalog SKUs. These are live reads, and no P/K product id appears in them.
- **Population is reached from catalog data.** `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` (203) converts `lb/ac`/`bu/ac` to seeds/acre (returns `null` when metadata is absent) and `#seedPopulationForCrop` (229) computes planted/final-stand population plus band acceptance. Population is planted-side state, not a P/K effect; the prompt asks only that these be distinct and live, which they are.
- **Removal basis matches the scope guardrail.** `src/farmbench/engine/nutrient-demand.ts#NUTRIENT_REMOVALS` gives corn/corn_early `phosphorusP2O5LbPerUnit: 0.4` and `potassiumK2OLbPerUnit: 0.3` (299-306); `#cropNutrientRemovalKgHa` (478) converts those to elemental kg/ha, so the "roughly 0.40 P₂O₅ / 0.30 K₂O per corn bushel" anchor is current source.
- **Dependent reads use persisted truth.** `get_nutrient_status` reads `field.soil` and stand uptake; the tool never accepts a caller "I applied P" flag. The fertilize result reports `rateSource`/`effectiveRateLbPerAcre` but that label is not consumed by settlement — settlement reads the persisted `effectData.rateLbPerAcre` (`crop-operations.ts:536, 570-576`).

## Findings

- **PK-12 (Medium)** — zoned P/K pool not reflected in enterprise reads.
- **PK-11 (High)** — zoned P/K expense not posted (also a settlement gate here).
- No defect found in the whole-field P/K → quality → yield → NAV chain.
