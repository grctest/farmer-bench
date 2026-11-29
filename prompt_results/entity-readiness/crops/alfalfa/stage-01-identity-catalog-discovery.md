# Stage 1 — Identity, catalog and discovery — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| `alfalfa` resolvable and CROP_IDS member | catalog/crops.ts#loadCropCatalog; schemas.ts:43-61 | source-verified | Exposed | Guide exposes row. |
| Per-cut GDD, null N fields, 0.5 stand | alfalfa.json#gdd/#nitrogen_credit_lb_ac/#nitrogen_reference_lb_ac/#planting | source-verified | Reachable | 17.5 lb/ac and 25 L/ha. |
| SPECIALTY_CROP_IDS membership | catalog/crops.ts:218 | source-verified | Effective | Specialty programme access. |
| Hay handling profile | grain-handling.json#alfalfa | source-verified | Observable | 20–30/14–16/15–18/22%. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args are normalized and validated before the handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Catalog magnitudes are engine-authoritative — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- AF-02 (Medium): prompt price is stale.
