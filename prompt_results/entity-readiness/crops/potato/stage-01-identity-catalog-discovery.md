# Stage 1 — Identity, catalog and discovery — Fully functional

**Verdict: Fully functional.** All claims below are labelled **source-verified** from direct reads of the current working tree; `runtime-probed: NOT RUN` where a dispatcher path would be needed. Design-map context came from the permitted `lat.md/` implementation docs (committed-artifact), never from `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| `potato` resolves from catalog | catalog/crops.ts#loadCropCatalog; catalog/data/crops/potato.json | source-verified | Exposed | `get_crop_guide` reads all rows. |
| Root/row/pollination flags live | potato.json#flags/#pollination_effect; bees.ts:518; crop-completion-harvest.ts:1004 | source-verified | Effective | Boost reaches harvest value factor. |
| 2200 lb/ac seed, 3733 seed pieces/ha fs25, null stand | potato.json#planting; seed-populations.ts:79,142 | source-verified | Reachable | 8 seeds/lb provisional. |
| Tuber profile 75–80%, 4–10 °C/90–95% RH, 7–14 d, cure | grain-handling.json#potato | source-verified | Observable | Cure notes 10–15 °C. |
| CONTRACT_GATED_CROPS/SPECIALTY_CROP_IDS membership | timing-curves.ts:991,1016; catalog/crops.ts:218 | source-verified | Effective | Fallback semantics, not hard gate. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — Catalog-authoritative; no caller-supplied identity — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → tool handler → engine mutation → scheduler (`createSchedulerSystem`, src/farmbench/engine/scheduler/index.ts) → Night (`runTick`, src/farmbench/engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Membership changes settlement mode and specialty programme access — source-verified.
- **observable** — `buildObservation` (src/farmbench/engine/observe.ts:2702), `get_field_status` (src/farmbench/tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (src/farmbench/engine/ledger.ts:141), `scoreFarmRun` (src/farmbench/engine/scoring.ts:968), `assertStateInvariants` (src/farmbench/engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); a second-season or terminal-state claim is `runtime-probed: NOT RUN` and is not asserted. Source paths for replay guards are listed per stage.

## Stage findings

- F-POT-01 (High): contract membership is a price fallback, not a hard prerequisite.
