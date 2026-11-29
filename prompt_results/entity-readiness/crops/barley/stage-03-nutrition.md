# Stage 3 — Nutrition — good and bad — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Fertilizer converts to N/P/K | engine/fertilizer.ts#fertilizerNutrientApplication | source-verified | Executed | Unknown product rejected at tool boundary. |
| Uptake curve and N stress | engine/nutrient-demand.ts#cumulativeBetaUptake,#betaUptakePeak; engine/crop-nutrients.ts#applyCropNutrientUptake | source-verified | Effective | Liebig min, not additive. |
| N drives protein | engine/crop-nutrients.ts#barleyProteinPctFromNitrogen:127 | source-verified | Effective | 9.5+(effectiveN-60)*0.022 clamped 7–16. |
| Harvest export debits soil | engine/crop-nutrients.ts#settleCropNutrientsAtHarvest | source-verified | Settled | Capped by available soil pool. |
| Wet-ground N loss | engine/soil.ts#dailyDenitrificationLossKgHa,#nutrientMassBalance | source-verified | Effective | Source-verified math; runtime-probed NOT RUN. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `fertilize_field` binds input inventory and work order; staged N is observable via protein projection — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Over-application lowers malting grade through protein overshoot (`crop-completion-harvest.ts:683-700`) — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-BAR-01 (Low): symbol lives in `crop-nutrients.ts`, not `crop-quality.ts`.
