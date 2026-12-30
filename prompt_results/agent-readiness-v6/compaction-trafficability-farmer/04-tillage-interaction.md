# 04 Tillage interaction

Public path: `set_tillage_system` (`M/A/E`), then `start_work_order operation=till` (`M/A/E`), then `activate_work_order` (`M/A/E`). There is no `till_field` tool.

## Evidence matrix

| Gate | Public tool / action | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `set_tillage_system` (field_work, order 24.5, `M/A/E`) | one registration; schema admits `field_id`, `system` | `field-work.ts` writes `field.tillageSystem`; validates via `isTillageSystem` | none | persisted on `FieldState` | reflected in `get_field_status` | none | `src/farmbench/tools/registry/field-work.ts#set_tillage_system` | source-verified |
| Exposed | `start_work_order` (scheduler, order 10) with `operation: 'till'` | one registration; schema admits `operation`, `depthCm`, `passes`, `trafficOverride` | `createOperationWorkOrder` → `planTillEffect` (bounds depth 0–20 cm, passes 1–3, optional deep-till settings) → creates a `till` order with `effectData.kind: 'till_soil'` | `runScheduler` advances it | `WorkOrderState` with effect data; `allocateWorkOrderId` monotonic | `withActivationView` | fuel/wear posted on dispatch | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Exposed | `activate_work_order` (scheduler, order 12) | one registration | `activateOperationWorkOrder` computes the shared `machineCapabilityVerdict` and binds machine/operator | scheduler | order status `active` | `enablingTool` on refusal | none | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Reachable | all three | `set_tillage_system` and `till` need only an existing field and a capable machine + operator; no hidden state | — | — | — | — | — | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Executed | dispatcher | args validated, aliases normalized, one rejection independent | — | `createSchedulerSystem` → `runScheduler` → completion calls `applyFieldOperationCompletion` (scheduler index line ~2633) | — | — | — | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Effective | policy engine | `TILLAGE_POLICIES` (conventional/reduced/strip_till/no_till/ridge) with fuel, erosion, residue-ordering and compaction factors; `tillagePolicyFor` defaults to conventional | `applyFieldOperationCompletion` reads `tillagePolicyFor` and writes `residueKgHa`, `compaction`, `deepCompaction`, `rootingDepthCm`, `seedbedQuality`, `weedSeedbank`, phosphorus stratification | both dispatch (`till` fuel multiplier) and completion | field state; invariants `assertSoilState` | — | fuel × `tillagePolicyFor(...).fuelMultiplier` at dispatch | `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` | source-verified |
| Effective | no-till refusal | `tillageSystemForbids(field,'till')` for `no_till`/`strip_till` | `createOperationWorkOrder` returns `TILLAGE_SYSTEM_CONFLICT` before creating an order | — | no state mutation | — | no charge | `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` | source-verified |
| Effective | residue / erosion | `tillagePolicySettlement` decays residue by `2×(1−retention)` per tick and relieves compaction slowly; erosion uses `erosionMultiplier` | `settleFieldWeatherAndSoil` in `agronomy-field-weather.ts` on every agronomy tick | agronomy tick | `residueKgHa`, `compaction` persisted | `get_erosion_status` | none | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | source-verified |
| Observable & recoverable | `get_field_status` | shows `compaction`, `seedbedPrepared`, `seedbedQuality`, `seedbedCurrentYear`, `erosionLossKgHa` | — | — | — | — | — | `observability.ts#getFieldStatus` | source-verified |
| Settled & durable | once | completion is keyed by order id and zone commits are idempotent; dispatcher applies completion once (`!isZoneCommittableOp` guard) | — | — | survives tick boundary | — | fuel/wear posted exactly once per order | `scheduler/index.ts` completion branch | source-verified |
| Repeatable | second pass | same path; depth/pass inputs re-validated | — | — | — | — | — | — | source-verified |

## Trace

- `set_tillage_system` validates the system string against `isTillageSystem` and writes `field.tillageSystem` directly. It is a plain field write with no schedule or cost.
- `start_work_order operation=till` runs `createOperationWorkOrder`:
  1. refuses `till` where `tillageSystemForbids` (`no_till`, `strip_till`; `ridge` forbids `plow` only);
  2. runs `planTillEffect` to normalize `depthCm` and `passes` into `till_soil` effect data;
  3. runs `workWindowGateForOrder(state, 'till', isTrafficable(field.soil) || trafficOverride)` — the outdoor window;
  4. creates the order with `trafficOverride` persisted when supplied.
- `activate_work_order` binds a capable machine and operator through `activateOperationWorkOrder`.
- On completion, `createSchedulerSystem` calls `applyFieldOperationCompletion`:
  - `compactionAfterPass` (wet WFPS >0.85 adds flat +0.15) then `relieved = wetBase × (compactionRetention / depthFactor) × policy.compactionFactor`, `compacted = min(1, relieved + uplift)`;
  - `residueRetention` blends the policy's `residueRetention`, implement condition and seedbed quality;
  - `soil.organicMatterPct` rises slightly from residue;
  - `seedbedPrepared`/`seedbedQuality`/`seedbedYearIndex` are stamped for same-year planting reads;
  - `waterway`/erosion multipliers come from the policy.
- Fuel and wear at dispatch multiply by `tillagePolicyFor(field).fuelMultiplier`.

## Defects observed

- **CT-10 (Medium).** `start_work_order operation=till` uses the raw `isTrafficable(field.soil)` predicate in the outdoor window gate, so a tile-reopened field is refused as `TRAFFICABILITY` even though `field.trafficable` (and the observation) is true (same root cause as CT-04).
- **CT-11 (Low).** `set_tillage_system` accepts a change with no cost, soil condition or one-change-per-year guard; a field can flip policies every phase. The description says "shapes residue, compaction and erosion on later till passes", so this is documented, but there is no friction against policy churn.
- **CT-12 (Low).** `get_field_status` does not publish the active `tillageSystem`, so the agent cannot confirm its own policy choice from the field read (only `seedbed*` and compaction are published).

## Status

- Evidence class: `source-verified`.
- Outcome: **functional** in source — policy selection, booking, activation, settlement, refusal and fuel/wear are all live and single-writer; only the shared-gate issue (CT-04/CT-01) touches this stage.
