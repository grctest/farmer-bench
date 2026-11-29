# Stage 10 — Sale economics by grade — Partially functional

**Verdict: Partially functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Canonical grade haircuts and settled price | grade-discounts.ts#GRADE_DISCOUNTS; market-sale-paths.ts#settledLotPriceCents | source-verified | Effective | Every sale call site shares the authority. |
| Contract fallback 0.8, no hard gate | timing-curves.ts#contractSettlementMode,#CONTRACT_FALLBACK_FACTOR:1027-1036 | source-verified | Effective | Prompt assumes a hard contract gate. |
| Contract and specialty programmes | specialty-contracts.ts:879 (ware_potato); tools/registry/markets-specialty.ts | source-verified | Effective | Grade/cure evidence gated. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (src/farmbench/tools/registry.ts:715) filters by phase, active domain and farm state; tool args are normalized and validated before any handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — US No.2/sample earn less than US No.1 — source-derived; runtime-probed NOT RUN.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — Caller price is ignored — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-POT-01 (High): contract membership is not a hard prerequisite.
