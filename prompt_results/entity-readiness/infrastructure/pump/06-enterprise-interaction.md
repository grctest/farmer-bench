# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | live reads of pump condition exist in engine and status tool, not just notices |
| Reachable | PASS | stock-water gate in herd tick and watering tools; irrigation gate at order creation |
| Executed | PASS | `waterSystemStatus` computes a pump service factor and a zero-supply clamp |
| Effective | PASS | failed pump drives stock-water `supplyL` to 0 → herd health penalty → persisted care loss; failed pump refuses new irrigation orders |
| Observable and recoverable | PASS | `STOCK_WATER_PUMP_FAILED` / `IRRIGATION_ASSET_FAILED` name ids and the repair tool |
| Settled and durable | PASS | herd condition/health persists; repair restores supply and derates |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** no single "pump service" tool; the interaction is reached via `get_infrastructure_status`, the watering tool gate and the irrigation order tools, all with established schemas.
- **Availability predicate:** `waterSystemStatus` needs a herd with `waterReserveL` and a seed/day; the tool gate uses the same status.
- **Handler:** `src/farmbench/engine/water-operations.ts#waterSystemStatus` (lines 269–316) computes `pumpServiceFactor = infrastructureKindFactor(state,'pump')`, collects `failedPumpAssetIds`, sets `failed` when `pumpServiceFactor <= 0`, and clamps `supplyL = 0` when failed — otherwise scales reserve by `(1−freezeFraction)*pumpServiceFactor`.
- **Engine mutation:** the computed `supplyL` is consumed by `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (lines 393–441): `waterOk = supplyL >= waterNeedL`; when false at Night it emits `STOCK_WATER_PUMP_FAILED` with `failedAssetIds` and `enablingTool:'repair_infrastructure_asset'`, and `!herdHasTickReserves` at line 570 applies a care penalty that lowers persisted herd condition (lines 566–578). `src/farmbench/tools/livestock/registry-livestock.ts#...` (line 2130) and `foundation.ts#...` (line 373) use the same status for the watering tool gate.
- **Scheduler/Night caller:** herd Night tick runs in the canonical `livestock` slot (`tick.ts#CANONICAL_SYSTEM_ORDER`); pump failure itself is stamped in `advanceInfrastructureNight` (Stage 3).
- **Persisted state and invariants:** herd condition/health and asset `failed` are persisted; invariant hub validates both seams.
- **Observation/alert:** notice `STOCK_WATER_PUMP_FAILED` message names the failed pump ids; `get_infrastructure_status` publishes `waterServiceAvailable` for pump.
- **Ledger/NAV settlement:** herd condition loss feeds NAV via livestock value; the pump asset itself is written down once (Stage 9).
- **Exact source symbols:** `waterSystemStatus`, `infrastructureKindFactor`, `herdHasTickReserves`, `failedInfrastructureKinds`, `assertIrrigationOrderGates`, `INFRASTRUCTURE_SERVICE_DERATES`.
- **Evidence class:** source-verified.

## Entity-specific checks

- The prompt's caution is resolved: `structureProvidesService` is indeed only a barn/shed read (`housing.ts#319`, `machinery-logistics.ts#1512`) and `failedStorageSpoilageFactor` only a linked bin/silo/cooler read — **but** a live pump read does exist: `waterSystemStatus` (and `failedInfrastructureKinds` in the irrigation gate). The interaction is therefore not assumed.
- The read changes persisted service state (stock-water supply → herd health penalty), not merely a notice.
- Correctly out of scope (source-confirmed): `farm-security.ts#theftUpliftForKind` covers only fence/gate; `derivePowerAvailabilityFactor` depends on grid/generator, not pump. No false power/theft credit is claimed.

## Findings

- No stage-specific finding. The general field-derate dead-write issue is recorded as `PU-GENERAL-DERATE-DEAD` (Stage 8 / [findings-and-fixes.md](findings-and-fixes.md)); pump service itself is carried by the live reads above.

Back to the [pack index](../README.md).
