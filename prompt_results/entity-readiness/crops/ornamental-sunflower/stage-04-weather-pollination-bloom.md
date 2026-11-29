# Stage 4 — Weather, pollination and bloom gate — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Celsius GDD and flowering forecast | sunflower_flowers.json#gdd; phenology.ts#predictedFloweringDayFor; observability.ts:635 | source-verified | Executed | No ±32. |
| Pollination boost changes quality | bees.ts:535; agronomy-field-weather.ts#canonicalPollinationFactor; crop-completion-harvest.ts:1004,1047 | source-verified | Effective | Live value, not a notice. |
| Bloom-stage cut gate | flower-contract.ts#flowerHarvestReady:130; crop-completion.ts:1212-1222 | source-verified | Executed | Cannot cut at any stage. |
| Rain/wind/heat quality gates | flower-quality.ts#flowerHarvestGrade:53 | source-verified | Effective | Damage reduces grade. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized/validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — No oilseed floweringHeatYieldFactor/grain-fill path applied to stems — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.
