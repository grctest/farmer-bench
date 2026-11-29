# Stage 1 — Identity, catalog and discovery — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of the current tree; dispatcher-path claims are `runtime-probed: NOT RUN`. Design-map context is a `committed-artifact`, never `plans/` or `deferred/`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| `sugar_beet` resolvable | catalog/crops.ts#loadCropCatalog; catalog/data/crops/sugar_beet.json | source-verified | Exposed | `get_crop_guide` reads row. |
| 55,000 seeds/ac and 0.65 stand | sugar_beet.json#planting; seed-populations.ts:158-162 | source-verified | Reachable | 34 L/ha fs25 provenance. |
| Coop contract and specialty membership | specialty-contracts.ts; catalog/crops.ts:218; timing-curves.ts:991 | source-verified | Effective | 0.8× fallback, not hard gate. |
| 1,550 °C-days at 4.4 °C shown | observability.ts:1480; sugar_beet.json#gdd | source-verified | Observable | Second-highest catalog GDD. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (src/farmbench/tools/registry-types.ts:357), `validateToolArgs` (src/farmbench/runner/tool-validation.ts:43), `invokeTool` (src/farmbench/runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args are normalized and validated before the handler runs — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (`createSchedulerSystem`, engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Root flag and contract membership reach settlement — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- SB-02 (Medium): two cited storability helpers are module-private.
