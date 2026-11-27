# Findings and fixes — Domestic well (`domestic_well`)

Audit date 2026-11-26. All findings are `source-verified` from current `src/`, catalog data and root docs; the published reference is `committed-artifact`. No `runtime-probed` claim: no dispatcher probe, `bun test`, check chain or live model was run. `historical` prior-report claims are not used as evidence.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 1 | 3 | 8 | 5 | 1 |

## WF-01 — Critical: Buying a surface right during an active drought writes a zero-capacity well and crashes invariants

- **Why / evidence:** tools/registry/water.ts#buy_water_right invoke (capacityLpm at :144-146) derives capacity as round(reliableFlowLpm x waterSourceDroughtAvailability(source, severity)). droughtSeverityForState (engine/water-rights.ts:271) returns 1 for an active 'drought' event; for river_surface_right the surface cutoff is 0.35+(1-0.75)x0.5 = 0.475 (catalog/water.ts:71-73), so at severity 1 availability is exactly 0 and capacityLpm becomes 0. acquireWaterRight (water-rights.ts:226-236) persists that 0 because it is finite. assertWater requires well.capacityLpm > 0 (engine/state/invariants-sensing-marketing-water.ts:375) and assertStateInvariants calls it on every tick (engine/tick.ts:103), effect (engine/effects.ts:115), scheduler cycle (engine/scheduler/index.ts:1257) and snapshot read (persistence/snapshot-storage.ts:344), so the next boundary throws a harness fault. `source-verified`.
- **Exact fix:** In tools/registry/water.ts, after computing capacityLpm return a specific SOURCE_UNAVAILABLE_DROUGHT rejection (with enablingTool 'buy_water_right' or a wait-for-drought-end hint) when capacityLpm <= 0; alternatively floor at 1 LPM with an explicit warning. Add the same >0 guard to engine/water-rights.ts#acquireWaterRight and a catalog-backed assertion in engine/water-rights.ts#wellCapacityMm so zero capacity cannot be persisted by any caller.
- **Positive regression:** with no drought active, buy_water_right {sourceId:'river_surface_right'} returns OK, capacityLpm 315, and the next tick's assertStateInvariants passes.
- **Negative regression:** with an active drought (severity 1), the same call returns SOURCE_UNAVAILABLE_DROUGHT, water state and cash are unchanged, and assertStateInvariants does not throw.

## WF-02 — High: The irrigation setback gate is wired but its three distance inputs have no producer

- **Why / evidence:** engine/water-rights.ts#fieldWaterSetbackCheck (:936-972) is called at order time (tools/registry/field-work.ts:204-248) and at settlement (water-rights.ts:1063-1076, deliveryFactor includes efficacyFactor 0.7 on breach). It reads field.distanceToWellM / distanceToWaterM / distanceToHouseM, declared optional on FieldState (engine/state/field-state.ts:180-182). A repository-wide grep finds no writer: no catalog parcel field, opening-state builder, or tool assigns these keys. Every live check therefore receives all three as undefined, breach is always false, efficacy is always 1 and no setback warning is ever emitted. The manure path explicitly warns setback_unknown:state_distances_required (tools/registry/manure.ts:495-500); the irrigation path does not. `source-verified`.
- **Exact fix:** Seed the three distances from the parcel catalog into FieldState in the opening-state builder (engine/scenario.ts / engine/facade.ts#createRun), or expose a bounded set_field_setbacks tool that writes them. In tools/registry/field-work.ts#irrigate_field, emit a setback_unknown warning when all three are undefined, mirroring the manure path, so the missing data is visible rather than silently neutral.
- **Positive regression:** a field 8 m from a ditch with a 25 mm pass returns setbackBreach:true, warnings ['runoff_routing:irrigation_water_to_ditch'], and settled soil water multiplied by 0.7.
- **Negative regression:** a field with no distances returns setback_unknown and no silent OK; today it returns OK with efficacy 1.

## WF-04 — High: Winterisation is free even though it avoids the 65,000 c burst bill

- **Why / evidence:** tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder (:1786-1880) stamps completion via engine/water-rights.ts#applyWinteriseCompletion (:795-817) with no ledger posting; createOperationWorkOrder charges no fee for this operation. The avoided consequence is BURST_PIPE_REPAIR_COST_CENTS = 65,000 (water-rights.ts:616) posted at Night by engine/agronomy-charges.ts#settleAgronomyCharges (:12-58). The persona's priced close-out is therefore a free insurance switch. `source-verified`.
- **Exact fix:** Publish WINTERISATION_COST_CENTS in engine/water-rights.ts and post a balanced ledger entry (utilities debit / cash credit) in createWinteriseIrrigationWorkOrder at the moment it stamps completion, deriving cash from postLedgerEntry/accountBalanceCents. Return ALREADY_WINTERISED for a second call in the same year so the fee posts once.
- **Positive regression:** winterising day 270 posts the published fee once, sets winterisedYearIndex/Day, and the Night burst check stands down.
- **Negative regression:** a second winterise_irrigation call the same year returns ALREADY_WINTERISED with no second fee and no state change.

## WF-05 — High: Source selection recommends a source it cannot physically deliver

- **Why / evidence:** catalog/water.ts#selectWaterSource (:94-116) filters only on annual_limit_ml >= requiredMl and waterSourceDroughtAvailability > 0, then sorts by waterSourceCostCents (energy only), reliability desc, id. It never applies waterSourceReliableFlowLpm (:44-52) or the capacity that buy_water_right will persist (tools/registry/water.ts:140-146). get_water_status (:52-74) supplies requiredMl as the sum of rights' annual limits, not crop-stage demand. At severity 0.4 the surface option is still available (cutoff 0.475) and cheaper at 9.9 c/ML, so it is recommended even though its reliable flow after cut is only ~50 LPM. `source-verified`.
- **Exact fix:** Extend selectWaterSource to accept required daily litres and filter by round(waterSourceReliableFlowLpm(source, reliability_pct/100) x waterSourceDroughtAvailability(source,severity)) >= requiredDailyLpm. In tools/registry/water.ts#get_water_status derive requiredMl from crop-stage demand rather than summing rights' limits, and return the recommended source's computed capacityLpm.
- **Positive regression:** at severity 0.4 with a 100 LPM requirement the well (113 LPM after cut) is recommended, not the 50 LPM river.
- **Negative regression:** at severity 1 no surface source is returned because availability is 0.

## WF-06 — Medium: Two electricity tariff authorities diverge

- **Why / evidence:** catalog/water.ts#waterSourceCostCents (:77-87) and buy_water_right's displayed economics use source.energy_cost_cents_per_kwh from water.json (domestic_well 12, river_surface_right 11). Settlement instead hardcodes 11/10/12 by right.sourceType in engine/water-rights.ts#applyIrrigateCompletion (:1105-1115); sourceToEngine (tools/registry/water.ts:21-37) deliberately drops energy_cost_cents_per_kwh from WaterSourceLike. A catalog tariff edit changes advice and source ranking but not the posted bill. `source-verified`.
- **Exact fix:** Persist energyCostCentsPerKwh on WaterAllocationState (engine/state/water-state.ts:8-21) from the catalog at purchase and read it in applyIrrigateCompletion in place of the literal 11/10/12; keep DEFAULT_ELECTRICITY_CENTS_PER_KWH only as the legacy fallback. Add an ignoredArgs note if a caller supplies a tariff.
- **Positive regression:** a catalog tariff of 14 c/kWh for the river results in a 14 c/kWh ledger debit at irrigation completion.
- **Negative regression:** the shipped 11 c/kWh surface tariff posts 11 c/kWh, matching the published catalog row.

## WF-08 — Medium: Feasibility ignores drought but settlement applies it

- **Why / evidence:** checkIrrigationFeasibility computes capacityMm via wellCapacityMm(well, input.acres) (engine/water-rights.ts:432-435) with droughtSeverity left at its default 0. applyIrrigateCompletion computes remainingCapacityMm via wellCapacityMm(well, order.acres, droughtSeverityForState(state)) (:1023-1031). A pass accepted at order time can therefore be silently clamped to a smaller appliedMm at completion; only over-allocation of the right produces a notice (:1039-1047), not a capacity clamp. `source-verified`.
- **Exact fix:** Add droughtSeverity to IrrigationFeasibilityInput (water-rights.ts:293-301), derive it in tools/registry/field-work.ts#irrigate_field from droughtSeverityForState(state), and emit an IRRIGATION_CAPACITY_CLAMPED notice when appliedMm < effectData.mm because of capacity.
- **Positive regression:** in an active drought, irrigate_field reports remainingCapacityMm already reduced by 25% and rejects an over-limit request with WELL_CAPACITY_EXCEEDED.
- **Negative regression:** without drought the same request succeeds; with drought the completion clamp is disclosed instead of silent.

## WF-09 — Medium: Drought severity is binary, so the published graded cuts are never exercised

- **Why / evidence:** waterSourceDroughtAvailability accepts a continuous 0..1 severity (catalog/water.ts:58-74) and wellCapacityMm likewise (water-rights.ts:256-268), but droughtSeverityForState (water-rights.ts:271-273) returns isEventActive(...)?1:0. The well cut is therefore either 1.0 or 0.75, the reclaimed cut either 1.0 or 0.9, and the surface cutoff either passes or zeroes; no intermediate severity is reachable from the live state. `source-verified`.
- **Exact fix:** Derive a graded severity from the active drought event's severity band plus seeded daily weather (engine/weather.ts#dailyWeather / engine/calibrated-weather.ts) in droughtSeverityForState, clamped to 0..1, and persist it for observation. Keep the event-present flag as the gate but use the graded value for cuts.
- **Positive regression:** a moderate drought day at severity 0.5 yields a 0.875 well factor and a surface availability of 1-0.5/0.475 (zero, since above cutoff).
- **Negative regression:** no event yields severity 0 and full delivery.

## WF-10 — Medium: Drought is baked into the purchased well and then discounted again

- **Why / evidence:** tools/registry/water.ts#buy_water_right multiplies reliable flow by waterSourceDroughtAvailability and persists the result as WellCapacityState.capacityLpm (:140-175). That capacity is permanent state. engine/water-rights.ts#wellCapacityMm then applies availability = 1 - severity*0.25 again at settlement (:264-267). A domestic well bought during drought keeps 104 LPM after the drought ends and is effectively 78 LPM while it lasts. `source-verified`.
- **Exact fix:** Persist the undiscounted catalog max/reliable flow in WellCapacityState.capacityLpm (or add a separate designCapacityLpm) and apply drought only once, transiently, inside wellCapacityMm and waterSourceDroughtAvailability; do not mutate design capacity at purchase. Record droughtSeverity in the returned buy_water_right data as advice only.
- **Positive regression:** after a drought ends the well returns to its catalog reliable flow of 138 LPM.
- **Negative regression:** during a severity-1 drought settlement discounts exactly once to 104 LPM, not 78 LPM.

## WF-11 — Medium: Buying the 150 LPM domestic well always regresses from the 3,000 LPM default

- **Why / evidence:** tools/registry/water.ts:147-151 compares the new capacity with priorCapacityLpm, defaulting to DEFAULT_WELL_FLOW_LPM = 3,000 (engine/water-rights.ts:69). The catalog domestic_well is 150 LPM, so a purchase always regresses: with allowCapacityRegression:false the tool returns VALIDATION_ERROR; without it the result only carries a warning while the new well permanently loses 95% of its pumping capacity. `source-verified`.
- **Exact fix:** Compare against a catalog-derived parity baseline for the field's parcel features instead of the provisional 3,000 LPM default, or make the lazily created default well (engine/water-rights.ts#defaultWell) use the catalog source's maxFlowLpm. Keep the explicit regression flag for genuine downgrades (420 -> 150 LPM).
- **Positive regression:** a home_yard field buying domestic_well succeeds without a spurious regression warning.
- **Negative regression:** buying a 150 LPM well over an existing 420 LPM surface well still returns VALIDATION_ERROR with allowCapacityRegression:false.

## WF-13 — Medium: Documented helpers have no production caller

- **Why / evidence:** grep across src/farmbench finds zero callers for engine/water-rights.ts#fieldWaterBudgetView (:1290), #frostGuardActiveOn (:1261), catalog/water.ts#waterSourceById (:36), engine/tile-drainage.ts#setOutletBlocked (:105), tools/registry/w3-read-tools.ts#waterBudgetFor (:66), engine/yield.ts#waterStressFactor (:89), and engine/timing-curves.ts#lodgingLossFactor (:676) outside validity/metamorphic.ts. frostGuardActiveOn's canonical predicate is duplicated inline at engine/agronomy.ts:1220; live water stress is engine/soil.ts#waterStress (:620) via agronomy.ts:1328. These are advisory-only, not implemented loops. `source-verified`.
- **Exact fix:** Either wire each helper at its documented call site (use frostGuardActiveOn at agronomy.ts:1220; use waterSourceById in buy_water_right instead of the inline .find) or relabel them explicitly as advisory in lat.md/land-water.md and lat.md/crops.md. Do not count them as stage passes.
- **Positive regression:** frost guard expiry is decided by the canonical helper and a previous-night guard protects the field.
- **Negative regression:** a two-day-old guard no longer protects and the helper returns false; today the inline duplicate defines the behavior.

## WF-15 — Medium: get_water_status omits the drought cut and the source tariff

- **Why / evidence:** tools/registry/water.ts#get_water_status (:51-89) returns raw state.water, an optional recommendedSourceId and per-field windowAdvice. It does not return droughtSeverityForState, per-source waterSourceDroughtAvailability, waterSourceReliableFlowLpm, waterSourceCostCents, or the remaining litres on each right beyond raw usedMl. An agent cannot see why a recommendation changed or what a pass will cost before committing. `source-verified`.
- **Exact fix:** Add a sources array to the tool data with id, sourceType, reliabilityPct, droughtSeverity, availabilityFactor, reliableFlowLpm, costCentsPerMl and recommended flag; add remainingLitres per right. Keep the raw water block for compatibility.
- **Positive regression:** under drought the agent sees river availability 0 and surface cost 9.9 c/ML before choosing the well.
- **Negative regression:** with no sources in the catalog the array is empty and no false scarcity is implied.

## WF-21 — Medium: Frost protection pays on any field, with no tender-crop or forecast eligibility

- **Why / evidence:** tools/registry/water-operations.ts#manage_water_ops action=frost calls armFrostProtection (:43-57) which charges FROST_PROTECTION_COST_CENTS for any existing field (:240-279) without consulting FROST_TENDER_CROPS (engine/water-rights.ts:820-828) or a forecast. advanceWaterOpsNight then calls frostProtectionOutcome with protectedCrop:true unconditionally (:295-298), so even a bare field receives a survival factor. `source-verified`.
- **Exact fix:** In armFrostProtection, require field.cropStand?.cropId in FROST_TENDER_CROPS and a forecastMinC at or below the crop hardiness from PLANTING_FROST_HARDINESS_C / a published buffer; return CROP_NOT_FROST_TENDER or NO_FORECAST_FROST with no charge otherwise.
- **Positive regression:** a tender pumpkin field with a -2 C forecast arms and pays 18,000 c, guarded at Night.
- **Negative regression:** a bare dryland field returns CROP_NOT_FROST_TENDER with cash unchanged.

## WF-16 — Low: Frost protection cost is duplicated in two modules

- **Why / evidence:** engine/water-rights.ts#frostProtectionOutcome hardcodes costCents 18_000 (:920) while engine/water-operations.ts#FROST_PROTECTION_COST_CENTS is a separate 18_000 (:27) used to pay at arm time (:254-275). advanceWaterOpsNight (:295-298) reads only survivalFactor from the outcome, so the two constants can drift. `source-verified`.
- **Exact fix:** Have frostProtectionOutcome import and return FROST_PROTECTION_COST_CENTS, or delete costCents from the outcome and let the arming tool be the single billing authority; add a cross-check in the same module so one constant cannot change alone.
- **Positive regression:** changing the published cost updates both the arm-time debit and any advisory readout.
- **Negative regression:** a second arm on the same day returns ALREADY_CONTAINED and posts nothing.

## WF-17 — Low: Provider-facing schemas omit handler aliases and required arguments

- **Why / evidence:** buy_water_right reads sourceId/source_id/source (tools/registry/water.ts:104) but the generated closed fallback schema (tools/input-schema-fallbacks.json, tools/input-schema-fallbacks.ts:709-728) admits sourceId and source, not source_id; normalizeToolArgKeys mirrors source_id at invoke (tools/registry-types.ts TOOL_ARG_ALIASES), so dispatch works but the provider view is narrower. test_well reads well_id (:229) which is neither in its fallback schema nor in TOOL_ARG_ALIASES. Neither tool has a REQUIRED_TOOL_ARGS entry (tools/registry.ts:271-331), so an empty call is schema-valid. `source-verified`.
- **Exact fix:** Add source_id to the buy_water_right fallback entry and well_id + wellId aliases to test_well (or add well_id -> wellId to TOOL_ARG_ALIASES); add REQUIRED_TOOL_ARGS entries for buy_water_right ([['fieldId','field_id'],['sourceId','source_id','source']]) and test_well ([['wellId','well_id','fieldId','field_id']]).
- **Positive regression:** a provider sending snake_case source_id/well_id sees them in exportToolSchemas and gets OK.
- **Negative regression:** a missing fieldId returns VALIDATION_ERROR with a named required path instead of UNKNOWN_FIELD.

## WF-18 — Low: applyWinteriseCompletion is documented as integration-owned but has live callers

- **Why / evidence:** The doc comment at engine/water-rights.ts:789-794 says the dispatch branch 'lives with the integration owner'. grep finds live callers at engine/crop-completion.ts#applyCropWorkOrderCompletion:2370 and tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder:1867. The prose is stale; the mechanic itself is wired. `source-verified`.
- **Exact fix:** Update the comment and lat.md/land-water.md#Water operations to name the two real callers. No runtime change required.
- **Positive regression:** docs point to the live completion path.
- **Negative regression:** a reader following the comment alone would wrongly classify the helper as dead and propose removing it.

## WF-19 — Low: Prompt symbol names drift from the registered tool names

- **Why / evidence:** The water prompts cite sensorIrrigationAdvice (a helper at engine/sensor-irrigation.ts:64, correctly wired) but there is no sensor_irrigation_advice tool; the public tool is schedule_irrigation (tools/registry/crop-animal-expansion.ts:245). walkPivotInspection is reached through inspect_pivot (tools/registry/field-work.ts:280), not a walk_pivot tool. Tile repair is repair_tile (tools/registry/infrastructure.ts:778), not repair_tile_blowout. All cited helpers do exist. `source-verified`.
- **Exact fix:** Keep the prompt citations as historical (do not silently delete them) and add a note beside each giving the live tool name. Optionally register thin aliases that delegate to the same handlers if provider discovery depends on the old names.
- **Positive regression:** an auditor resolves each prompt citation to a live symbol or records an absence finding.
- **Negative regression:** a naive grep for sensor_irrigation_advice or walk_pivot returns no tool registration.

## WF-20 — Low: Unbounded right years can produce an unsafe-integer cash posting

- **Why / evidence:** buy_water_right accepts years = Math.max(1, Math.floor(numberArg(...,'years',1))) (tools/registry/water.ts:123) with no ceiling and computes costCents at :124-128. A very large years value makes costCents exceed Number.MAX_SAFE_INTEGER; if cash is insufficient this returns INSUFFICIENT_FUNDS, but a funded caller reaches postLedgerEntry, whose validateEntries requires a positive safe integer (engine/ledger.ts:398-416) and throws a harness-classified TypeError rather than a typed validation result. `source-verified`.
- **Exact fix:** Clamp years to a published maximum (for example 10) in tools/registry/water.ts, return VALIDATION_ERROR with the bound in data, and assert Number.isSafeInteger(costCents) before the ledger call.
- **Positive regression:** years 3 prices 80 ML x 2,500 x 3 + 420 x 100 x 3 + acres x 1,000 exactly.
- **Negative regression:** years 1e9 returns VALIDATION_ERROR with no cash or state change and no harness fault.

## WF-99 — Verdict-level: Economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Why / evidence:** No operator authorization was given for a live dispatcher probe; no bun test, check chain or model provider was run. The published scripted-year result (README.md:3, CHANGELOG.md:9) is a committed-artifact for the whole-farm scripted driver, not a per-entity water margin. Source arithmetic can prove capacities, prices and impossibilities but cannot prove that a 365-day water path succeeds or pays. `committed-artifact` for the published baseline; no `runtime-probed` claim in this pack.
- **Exact fix:** With explicit authorization, run one fixed-seed (seed 3) 365-day public-dispatcher season per entity, with and without the proposed fixes, and record NAV, cash, energy, right purchase, frost/winterisation/burst and tile-maintenance deltas; do not infer entity profitability from the whole-farm reference.
- **Positive regression:** a reproducible per-entity season shows balanced postings and a measurable yield/cash delta attributable to the source or right.
- **Negative regression:** an identical seed produces a different NAV or a defect-driven margin (for example WF-01 crash or WF-04 free winterisation).
