# Stage 3: Planting execution

Trace `plant_field` from proposal to active work order, seed consumption, establishment factors, intended day and scheduler completion.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`plant_field` in `fieldWorkToolEntries` (field-work.ts, `field_work/*`); `createPlantingWorkOrder` (registry-work-order-planting.ts), `maybeActivateCropWorkOrder` (registry-work-orders.ts), `activate_work_order` (scheduler.ts:328), `applyCropWorkOrderCompletion` (crop-completion.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | field-work.ts#fieldWorkToolEntries plant_field | source-verified | Pass — single entry |
| Reachable | registry-work-order-planting.ts:255-267 | source-verified | Pass — warning, not hard gate |
| Executed | registry-work-orders.ts#maybeActivateCropWorkOrder; scheduler.ts:328 | source-verified | Pass — activation path |
| Effective | crop-completion.ts:758-775 | source-verified | Partial — V28-01 |
| Observable | work-order status reads | source-verified | Pass |
| Settled/durable | crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `plant_field` (`*`), `activate_work_order` (scheduler.ts:328, M/A/E-era activation gate)
- **Registration and availability predicate:** One registry entry per tool; activation requires bound machine and operator and passes `machineGrounded` (registry-work-order-activation.ts:189).
- **Handler / dispatcher validation & normalization:** Dispatcher validates/normalizes then calls `createPlantingWorkOrder`; it stores `finalPlantingOverride` from camel or snake key (registry-work-order-planting.ts:986-993, 1066).
- **Engine mutation:** `applyCropWorkOrderCompletion` computes `plantingJanDay` (:756), `plantingFitness` (:758-764) and `lateInsuranceFactor` (:768-775).
- **Scheduler / Night caller:** `maybeActivateCropWorkOrder` and `activateOperationWorkOrder` activate proposed/queued orders; completion runs in the scheduler system set.
- **Persisted state and invariants:** Stand, seed inventory and work-order status persisted; invariants validated on Night close.
- **Observation / alert / recovery:** `past_final_planting` warning and enabling tools on rejection; non-destructive.
- **Ledger / NAV settlement:** Seed cost and establishment factor flow to lot yield/value at completion.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V28-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
