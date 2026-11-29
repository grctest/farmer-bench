# Stage 1 — Identity, catalog and discovery — Fully functional

**Verdict: Fully functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| `cover_mix` resolvable; unique interseed flag | catalog/crops.ts#loadCropCatalog; cover_mix.json#planting.interseed_allowed; schemas.ts:43-61 | source-verified | Exposed | Only row with interseed_allowed true. |
| Null yield/base price and 38 lb N/5,000¢ service | cover_mix.json#yield_ceiling/#base_price/#nitrogen_credit_lb_ac/#soil_service_credit_cents_ac | source-verified | Reachable | Catalog-authoritative. |
| Three species population rows | seed-populations.ts:74-76 | source-verified | Effective | 18k/60k/25k seeds/lb. |
| cover_crop handling has no moisture/sale path | grain-handling.json#cover_mix | source-verified | Effective | No test weight or drying gate. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized and validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Catalog nulls drive the unsellable design — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- CM-04 (Low): sale channels still list cover_mix.
