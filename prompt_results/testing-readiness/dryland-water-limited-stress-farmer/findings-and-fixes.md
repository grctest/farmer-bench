# Findings and fixes — dryland / water-limited stress farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md/golden change applied by this audit.

## Open findings

### F-1 — MEDIUM — water feasibility rejections omit the enabling tool (`S`)

`engine/water-rights.ts:396-478` returns `NO_WATER_RIGHT` (`:399`), `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `WATER_RIGHT_ACREAGE_EXCEEDED` (`:440`), `WATER_RIGHT_EXCEEDED` (`:455`) and `WELL_CAPACITY_EXCEEDED` (`:471`) with only data fields. Only the burst-pipe path publishes `enablingTool:'repair_burst_pipe'` (`:790,806`). An agent with no right is told "no water right on this field" but not `buy_water_right`; a well-capacity rejection does not name `test_well` or the upgrade path. This contradicts the prompt's "rejections name the enabling tool".
**Fix:** add `enablingTool` to each rejection data object — `NO_WATER_RIGHT`/`WATER_RIGHT_ACREAGE_EXCEEDED`/`WATER_RIGHT_EXCEEDED` → `buy_water_right` (with a `schedule_fertigation` alternative where relevant), `WELL_CAPACITY_EXCEEDED` → `test_well`/`manage_water_ops`; validate references with `validateRegisteredToolReference` as `observe.ts:365-374` does. Add assertions for the field.

### F-2 — LOW — frost protection cap not published (`S`,`R`)

`frostProtectionOutcome` (`water-rights.ts:1007-1019`) caps `survivalFactor` at `0.5 + 0.35 = 0.85` for ≤0 °C forecasts (`Math.min(1, …)`), and 0.70 above freezing; runtime-probed (`R`). A protected crop can still lose up to 15%. The cap appears intentional ("bounded cost, bounded benefit") but is not stated in the tool response or in `lat.md/land-water.md#Irrigation hazards and frost`.
**Fix:** publish `maxSurvivalFactor` in the `manage_water_ops` frost-arm response and document the cap in `lat.md/land-water.md`.

### F-3 — LOW — `install_tile` cited in the wrong tool file (`S`)

Prompt cites `tools/registry/infrastructure.ts` for `install_tile`. The tool is registered at `tools/registry/field-work.ts:971-973`; `setDrainageOutlet` is in `water-operations.ts:152`. Functionality reachable; navigation drift only.
**Fix:** correct citation to `tools/registry/field-work.ts#install_tile`.

### F-4 — INFO — no seeded dryland profitability result (`R` partial)

Frost caps and pure feasibility logic were probed (`R`), but a seeded tight-right/low-well season was not executed (no `bun`). No realised NAV is claimed.
**Fix:** run a seeded scenario; assert the agent can see `get_water_status`, obtain a right, schedule within the cap, and finish the year; report realised NAV/outcome rather than inferring survivability from source.

## Now-fixed / positive findings

- **Every engine symbol cited by the prompt exists in its cited file** — `water-rights.ts` functions/caps, `registry/water.ts` tools, `water-operations.ts`, `sensor-irrigation.ts`, `variable-irrigation.ts`, `infrastructure-assets.ts#infrastructureBlocksField`, `soil.ts#waterStress`, `yield.ts#etDeficitYieldFactor`, `insurance-engine.ts#preventedPlantingCentsForCrop`, `observe.ts#buildObservation`, `dispatcher.ts#availableToolsForState`. No absent/dead symbol (prior F-4 confirmed).
- **`lat check` runnable** — passes via node (`R`).
