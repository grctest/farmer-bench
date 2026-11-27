# Findings and fixes — dryland / water-limited stress farmer

Ranked by severity. All findings are **source-verified**; no season or live model was executed. No fix was applied.

## F-1 — MEDIUM — water feasibility rejections omit the enabling tool

- `src/farmbench/engine/water-rights.ts:396-478` returns `NO_WATER_RIGHT` (`:399`), `WATER_RIGHT_ACREAGE_EXCEEDED` (`:440`), `WATER_RIGHT_EXCEEDED` (`:455`) and `WELL_CAPACITY_EXCEEDED` (`:471`) with only data fields. Only the burst-pipe path publishes `enablingTool: 'repair_burst_pipe'` (`:790,806`).
- Effect: an agent with no right is told "no water right on this field" but not `buy_water_right`; a well-capacity rejection does not name `test_well` or the source-upgrade path. This directly violates the prompt's "rejections name the enabling tool" requirement.
- Fix: add `enablingTool` to each rejection data object — `NO_WATER_RIGHT` → `buy_water_right`, `WATER_RIGHT_ACREAGE_EXCEEDED` → `buy_water_right`, `WATER_RIGHT_EXCEEDED` → `buy_water_right`/`schedule_fertigation` alternative, `WELL_CAPACITY_EXCEEDED` → `test_well` (and `manage_water_ops` where relevant). Validate each reference with `validateRegisteredToolReference` as observation alerts do (`observe.ts:365-374`). Add tests asserting the field.

## F-2 — LOW — frost protection is capped below full survival

- `water-rights.ts:1007-1019` caps `survivalFactor` at 0.85 (0.5 + 0.35 for ≤0 °C). A protected crop can still lose up to 15% under the worst forecast, so "arm frost protection" is not a guaranteed save.
- This appears intentional ("bounded cost, bounded benefit"), but the tool description should state the cap so agents do not treat it as insurance. Fix: publish `maxSurvivalFactor` in the `manage_water_ops` frost-arm tool response and in `lat.md/land-water.md#Irrigation hazards and frost`.

## F-3 — INFO — no seeded dryland profitability result

- No `bun` binary on PATH and no live-model authorisation; `lat check` also failed on broken `@lat.md/core` / `@lat.md/stemmer` resolution. F-3 of other audits records the same environment blocker.
- Fix: run a seeded tight-right/low-well scenario and assert the agent can see `get_water_status`, obtain a right, schedule within the cap, and finish the year without an unwinnable terminal state. Report the realised NAV/outcome rather than inferring survivability from source.

## F-4 — INFO — positive finding

- Every source symbol cited by this prompt was found in its cited file (`water-rights.ts` functions/caps, `registry/water.ts` tools, `water-operations.ts`, `sensor-irrigation.ts`, `variable-irrigation.ts`, `infrastructure-assets.ts`, `soil.ts#waterStress`, `yield.ts#etDeficitYieldFactor`, `insurance-engine.ts#preventedPlantingCentsForCrop`, `observe.ts#buildObservation`, `dispatcher.ts#availableToolsForState`). No stale/absent symbol was found for this audit.
