# Stage 2 — Work enabled and compatibility

**Stage verdict: Partially functional.** An attach/power/capability check exists and is live at `configure_machine` and order activation, but it only runs when an explicit attachment is supplied, and the shared capability verdict does not verify plant capability on the bound implement.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| Exposed — `configure_machine` | `machinery-configure.ts#configureToolEntries` (referenced by `lat.md/tool-catalog.md`); `tools/registry.ts:169` | source-verified | PASS |
| No shadow `plant` registration | `TOOL_REGISTRY` duplicate-name throw `tools/registry.ts:432-441`; `EQUIPMENT_OPERATIONS` includes `plant` `catalog/equipment.ts:8-29` | source-verified | PASS |
| 150 hp floor rejects underpowered tractor with code | `checkMachineConfigure` `engine/machinery.ts:463-497` returns `IMPLEMENT_INCOMPATIBLE` with reason; called `machinery-configure.ts:143` and `registry-work-order-activation.ts:852-869` | source-verified | PASS (when attachment supplied) |
| Attach/switch time charged | `checkMachineConfigure` `engine/machinery.ts:510-523` (`ATTACH_SWITCH_HOURS`); activation `:874-879` | source-verified | PASS |
| `machineryToolEntries` exposes attachment | `tools/registry/machinery.ts:180` + `get_machinery_status` attachmentId `:289` | source-verified | PASS |
| Cannot work unattached / without seed | Seed gate `registry-work-order-planting.ts:1046-1057`; attachment gate only when `attachmentId` provided `registry-work-order-activation.ts:764-794`; capability check for `plant` omitted `engine/scheduler/machine-capability.ts:122-140` | source-verified | PARTIAL (F1/F12) |
| Reachable — delivered/grounded/out-of-service | `machineCapabilityVerdict` `engine/scheduler/machine-capability.ts:74-104` | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema:** `configure_machine` (`tools/registry/machinery-configure.ts`), generated schema keys per `tools/input-schema-fallbacks.json` include `attachmentId`, `machineId`, `optionIds`, `options`, `implementWeightKg`, `operation`, `cropId`, `tyrePressureKpa`, `ballastKg`. `activate_work_order` keys in the same file include `attachmentId`, `machineId`, `operatorId`, `implementWidthKg`/`implementWeightKg`.
- **Registration / availability predicate:** `machineryToolEntries` merged at `tools/registry.ts:169`; phase/state filter `tools/registry.ts:498-517`; no separate phase lock for `configure_machine`.
- **Handler:** `configure_machine` calls `checkMachineConfigure` `tools/registry/machinery-configure.ts:143`; activation calls it `tools/registry-work-order-activation.ts:852-862`.
- **Engine mutation:** `configure.implementWeightKg` stamped from options (`tools/registry/machinery.ts:446-452`, `:795-801`; `machinery-configure.ts:331,412`); `machine.attachmentId` stamp on activation (`:857-859`, `machineStampChanged` `:874`).
- **Scheduler / Night caller:** `machineCapabilityVerdict` reused by `runScheduler` `engine/scheduler/index.ts:703-709`; capacity gate `engine/scheduler/capacity.ts:65,91`.
- **Persisted state + invariants:** `configure` seam validated `engine/state/invariants-foundation.ts:290-292,812-819`; bound machine uniqueness `engine/state/invariants.ts:842`.
- **Observation / alert:** `get_machinery_status` reports `attachmentId`, `grounded`, `delivered`, `hoursUntilService` `tools/registry/machinery.ts:239-300`.
- **Ledger / NAV settlement:** `configure_machine` option price posts once through the existing ledger (`machinery-configure.ts` option pricing path); option weight (not price alone) flows into compaction at plant (see stage 9).
- **Exact source symbols:** `engine/machinery.ts#checkMachineConfigure:463`, `#GROUNDED_CONDITION:332`; `tools/registry/machinery-configure.ts#configureToolEntries`; `tools/registry-work-order-activation.ts#resolveMachineBinding:753`, `#activateWorkOrder` (binding gate `:852`); `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68`; `tools/registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`.
- **Evidence class:** source-verified; no runtime probe.
