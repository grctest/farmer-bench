# Stage 3 — Planting execution (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

`plant_field` creates a proposed/queued/active work order with real seed units, machine and operator; scheduler completion applies establishment factors and the intended planting day. Partial because the override rides this path into coverage (V28-01).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `plant_field` (`*`, field-work) | `field-work.ts#fieldWorkToolEntries` | source-verified |
| Work-order creation | `registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Activation | `registry-work-orders.ts#maybeActivateCropWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Scheduler completion | `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Seed units / effectData | `registry-work-order-planting.ts:988-995,1068`; `invariants-foundation.ts:828-829` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY`, `tool-validation.ts#validateToolArgs`, `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** `plant_field` action `plant`, phase `*`; handler `createPlantingWorkOrder` accepts seed SKU, machine/operator and timing overrides; bounds-checks at `:996-1009`.
- **Registration & availability:** single `field_work` entry; gated by `availableToolsForState` phase/domain and enabling inventory/cash.
- **Handler:** builds effectData including `finalPlantingOverride` (`:1068`), proposes or activates via `maybeActivateCropWorkOrder`.
- **Engine mutation:** seed inventory consumption on activation; `applyCropWorkOrderCompletion` computes planting fitness (`:758-764`), seed-lot establishment (`:779-784`) and late insurance factor (`:768-775`).
- **Scheduler/Night caller:** scheduler advances proposed→queued→active; completion writes persisted stand state.
- **Persisted state/invariants:** intended planting day stored in effectData; boolean override type-checked by `invariants-foundation.ts:828-829`.
- **Observation/alert:** warnings from `collectPlantingWarnings` (override suppresses past-final warning).
- **Ledger/NAV settlement:** no payment for proposed-only orders; activation binds seed and machine; yield/insurance factor reaches NAV via completion.
- **Exact source symbols:** `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-orders.ts#maybeActivateCropWorkOrder`, `registry-work-order-activation.ts#activateOperationWorkOrder`, `crop-completion.ts#applyCropWorkOrderCompletion`.

**Residual:** V28-01 (High) — a booked order can pay for seed while carrying a caller-declared override that voids the insurance consequence. Bound-versus-queued seed consumption and intended-day persistence are otherwise source-supported.
