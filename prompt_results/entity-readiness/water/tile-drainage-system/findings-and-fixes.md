# Findings and fixes — Tile drainage system (`DEFAULT_TILE_SYSTEM`)

Audit date 2026-11-26. All findings are `source-verified` from current `src/`, catalog data and root docs; the published reference is `committed-artifact`. No `runtime-probed` claim: no dispatcher probe, `bun test`, check chain or live model was run. `historical` prior-report claims are not used as evidence.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 2 | 4 | 3 | 1 |

## WF-02 — High: The irrigation setback gate is wired but its three distance inputs have no producer

- **Why / evidence:** engine/water-rights.ts#fieldWaterSetbackCheck (:936-972) is called at order time (tools/registry/field-work.ts:204-248) and at settlement (water-rights.ts:1063-1076, deliveryFactor includes efficacyFactor 0.7 on breach). It reads field.distanceToWellM / distanceToWaterM / distanceToHouseM, declared optional on FieldState (engine/state/field-state.ts:180-182). A repository-wide grep finds no writer: no catalog parcel field, opening-state builder, or tool assigns these keys. Every live check therefore receives all three as undefined, breach is always false, efficacy is always 1 and no setback warning is ever emitted. The manure path explicitly warns setback_unknown:state_distances_required (tools/registry/manure.ts:495-500); the irrigation path does not. `source-verified`.
- **Exact fix:** Seed the three distances from the parcel catalog into FieldState in the opening-state builder (engine/scenario.ts / engine/facade.ts#createRun), or expose a bounded set_field_setbacks tool that writes them. In tools/registry/field-work.ts#irrigate_field, emit a setback_unknown warning when all three are undefined, mirroring the manure path, so the missing data is visible rather than silently neutral.
- **Positive regression:** a field 8 m from a ditch with a 25 mm pass returns setbackBreach:true, warnings ['runoff_routing:irrigation_water_to_ditch'], and settled soil water multiplied by 0.7.
- **Negative regression:** a field with no distances returns setback_unknown and no silent OK; today it returns OK with efficacy 1.

## WF-03 — High: Tile design is caller-controlled and unbounded at a fixed catalog price

- **Why / evidence:** tools/registry/field-work.ts#install_tile (:920-1062) builds TileSystem from numberArg(input,'spacingM'|'depthM'|'drainageCoefficientMmPerDay', DEFAULT_TILE_SYSTEM values) but pins installCostCentsPerAcre to 95,000. engine/tile-drainage.ts#validateTileSystem (:60-79) only requires finite positive values, with no upper bound, and no field.drainage validator exists in engine/state/invariants*.ts. A caller can request drainageCoefficientMmPerDay = 1e9 and pay the same 95,000 c/acre, producing an unphysical drain that permanently governs water-rights irrigation settlement. `source-verified`.
- **Exact fix:** Add published bounds in engine/tile-drainage.ts#validateTileSystem (for example spacingM 5..60, depthM 0.3..3, drainageCoefficientMmPerDay 1..50, all finite) and return VALIDATION_ERROR from install_tile on any out-of-range value before cost/ledger. Add assertDrainage to engine/state/invariants-extra.ts and call it from assertStateInvariants.
- **Positive regression:** spacingM 15 / depthM 1.1 / coefficient 12 installs at 95,000 c/acre and drains at 12 mm/day.
- **Negative regression:** coefficient 1e6 returns VALIDATION_ERROR with cash, ledger and field.drainage unchanged (today it installs successfully).

## WF-12 — Medium: The published nightly trafficability gain is computed and discarded

- **Why / evidence:** engine/tile-drainage.ts#drainageNightEffects (:643-677) returns trafficabilityGain from drainageTrafficabilityGain (:293-305). engine/automation.ts#advanceDrainageNight (:143-232) consumes only effects.annualMaintenanceCents, effects.decayed and effects.pondDepthMm; the gain is never persisted. The live trafficability reopening path is the separate tileReopensField call in engine/agronomy.ts:854. `source-verified`.
- **Exact fix:** Persist trafficabilityGain on FieldDrainage in advanceDrainageNight and have tileReopensField consume it (or remove the field from the published DrainageNightEffects seam if it is advisory). Ensure a blowout or blocked outlet reduces the persisted gain to 0.0375 / 0.0625 of design.
- **Positive regression:** a sound tiled field stores gain 0.25 and reopens at the published threshold.
- **Negative regression:** after applyTileBlowout the stored gain falls to 0.0375 and the field stays untrafficable.

## WF-13 — Medium: Documented helpers have no production caller

- **Why / evidence:** grep across src/farmbench finds zero callers for engine/water-rights.ts#fieldWaterBudgetView (:1290), #frostGuardActiveOn (:1261), catalog/water.ts#waterSourceById (:36), engine/tile-drainage.ts#setOutletBlocked (:105), tools/registry/w3-read-tools.ts#waterBudgetFor (:66), engine/yield.ts#waterStressFactor (:89), and engine/timing-curves.ts#lodgingLossFactor (:676) outside validity/metamorphic.ts. frostGuardActiveOn's canonical predicate is duplicated inline at engine/agronomy.ts:1220; live water stress is engine/soil.ts#waterStress (:620) via agronomy.ts:1328. These are advisory-only, not implemented loops. `source-verified`.
- **Exact fix:** Either wire each helper at its documented call site (use frostGuardActiveOn at agronomy.ts:1220; use waterSourceById in buy_water_right instead of the inline .find) or relabel them explicitly as advisory in lat.md/land-water.md and lat.md/crops.md. Do not count them as stage passes.
- **Positive regression:** frost guard expiry is decided by the canonical helper and a previous-night guard protects the field.
- **Negative regression:** a two-day-old guard no longer protects and the helper returns false; today the inline duplicate defines the behavior.

## WF-14 — Medium: Nightly drainage never changes field soil water

- **Why / evidence:** engine/automation.ts#advanceDrainageNight calls drainageNightEffects and receives effects.drainedMm (:154) but writes only pondDepthMm and decayed condition to field.drainage (:164-171). The real soil-water drain is a separate quarter-day flux in engine/agronomy-field-weather.ts:255-269 feeding updateSoilWithFlux. The advertised Night soil effect therefore does not happen, and simply applying drainedMm at Night would double-count the same water. `source-verified`.
- **Exact fix:** Choose one authority: either apply effects.drainedMm to field.soil.waterMm in advanceDrainageNight and remove tileDrainageMm from the agronomy-field-weather flux, or keep the flux as the sole writer and stop publishing drainedMm as a Night effect. Post a DRAINAGE_NIGHT notice that reports the applied mm.
- **Positive regression:** a tiled field with 5 mm surplus loses exactly 5 mm of soil water over one day, once.
- **Negative regression:** a blowout cuts the drained amount to 0.75 mm, and no second deduction occurs at the other pass.

## WF-15 — Medium: get_water_status omits the drought cut and the source tariff

- **Why / evidence:** tools/registry/water.ts#get_water_status (:51-89) returns raw state.water, an optional recommendedSourceId and per-field windowAdvice. It does not return droughtSeverityForState, per-source waterSourceDroughtAvailability, waterSourceReliableFlowLpm, waterSourceCostCents, or the remaining litres on each right beyond raw usedMl. An agent cannot see why a recommendation changed or what a pass will cost before committing. `source-verified`.
- **Exact fix:** Add a sources array to the tool data with id, sourceType, reliabilityPct, droughtSeverity, availabilityFactor, reliableFlowLpm, costCentsPerMl and recommended flag; add remainingLitres per right. Keep the raw water block for compatibility.
- **Positive regression:** under drought the agent sees river availability 0 and surface cost 9.9 c/ML before choosing the well.
- **Negative regression:** with no sources in the catalog the array is empty and no false scarcity is implied.

## WF-17 — Low: Provider-facing schemas omit handler aliases and required arguments

- **Why / evidence:** buy_water_right reads sourceId/source_id/source (tools/registry/water.ts:104) but the generated closed fallback schema (tools/input-schema-fallbacks.json, tools/input-schema-fallbacks.ts:709-728) admits sourceId and source, not source_id; normalizeToolArgKeys mirrors source_id at invoke (tools/registry-types.ts TOOL_ARG_ALIASES), so dispatch works but the provider view is narrower. test_well reads well_id (:229) which is neither in its fallback schema nor in TOOL_ARG_ALIASES. Neither tool has a REQUIRED_TOOL_ARGS entry (tools/registry.ts:271-331), so an empty call is schema-valid. `source-verified`.
- **Exact fix:** Add source_id to the buy_water_right fallback entry and well_id + wellId aliases to test_well (or add well_id -> wellId to TOOL_ARG_ALIASES); add REQUIRED_TOOL_ARGS entries for buy_water_right ([['fieldId','field_id'],['sourceId','source_id','source']]) and test_well ([['wellId','well_id','fieldId','field_id']]).
- **Positive regression:** a provider sending snake_case source_id/well_id sees them in exportToolSchemas and gets OK.
- **Negative regression:** a missing fieldId returns VALIDATION_ERROR with a named required path instead of UNKNOWN_FIELD.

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
