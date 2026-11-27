# Stage 3 — Work enabled, crop scope and compatibility

**Stage verdict:** **Partially functional**. Tractor power, `plant` capability, attach (0.5 h) / travel (8 kph), operator qualification, grounding and delivery gates are live. But `[potato]` crop scope is not enforced for `plant` (PP4-02), catalog 3 m / 3 ac/h capacity is not authoritative (PP4-03), a laid-up planter can still be hitched (PP4-07), and the width/speed arguments are hidden from the exported schema (PP4-04/PP4-03).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Exposed — `plant` in catalog capabilities + configure/activation tool | `equipment.json:736`; `tools/registry/machinery-configure.ts`; `tools/registry-work-order-activation.ts:800-884` | source-verified | PASS |
| Reachable — crop scope `[potato]` checked at activation | `engine/scheduler/machine-capability.ts:122-218` (harvest-only); `engine/machinery.ts:463-532` | source-verified | **FAIL — PP4-02** |
| Reachable — 150 hp tractor, 0.5 h attach, 8 kph travel accrue | `engine/machinery.ts:431-436,463-524`; `registry-work-order-activation.ts:852-879` | source-verified | PASS |
| Reachable — operator qualification binds or queues | `registry-work-order-activation.ts:150-268`; `registry-work-order-zones.ts:269-369`; `tools/registry-work-orders.ts:1453-1533` | source-verified | PASS |
| Executed — no double-booking of committed/grounded/laid-up machine | `boundMachineIds` via `invariants.ts:842`; `machine-capability.ts:74-105`; `registry-work-order-zones.ts:281-305` | source-verified | PARTIAL — laid-up not filtered (PP4-07) |
| Effective — 3 ac/h follows width/speed/rate factor | `registry-work-orders.ts:316-320`; `engine/physics.ts:66-98`; `scheduler/index.ts:598-602`; `equipment.json:726-728` | source-verified | **FAIL — PP4-03** |
| Observable — scope mismatch/qualification reason disclosed | `machine-capability.ts:74-140`; `observe-alerts.ts` (breakdown/qualification alerts) | source-verified | PARTIAL — no plant-scope rejection |

## Full trace

- **Public tool / action + exact schema.** `plant_field` (crop-specific work order, `registry-work-order-planting.ts:385-1123`) and `activate_work_order` / `configure_machine` (`tools/registry-work-order-activation.ts`, `tools/registry/machinery-configure.ts`). The plant order accepts `implementWidthM`/`speedKmh` caller arguments that the generated schema omits (PP4-04/03). Id aliases `machine_id`→`machineId`, `operator_id`→`operatorId`, `equipment_id`→`equipmentId` are normalized at invoke (`registry-types.ts:206-305`).
- **Registration / availability predicate.** Work-order tools are phase-gated (`tools/registry.ts:452-483,498-517`); no livestock-only gating for plant. `maybeActivateCropWorkOrder` (`registry-work-orders.ts:1453-1533`) chooses explicit machine+operator binding, auto-binding via `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269-369`), or a `QUEUED` order with `enablingTool: activate_work_order`.
- **Handler.** `activateOperationWorkOrder` checks operator existence/certification/fatigue (`registry-work-order-activation.ts:95-268`), then `machineCapabilityVerdict` against `state/catalog` (`:552-570`); the configure path calls `checkMachineConfigure` with power/required power/capabilities (`:852-869`) and returns `switchHours`/`switchKm`/`transportWidthM` (`:870-883`). Auto-binding filters delivered, non-grounded, non-out-of-service, unbound machines (`registry-work-order-zones.ts:286-305`).
- **Engine mutation.** Activation binds `machineId`/`operatorId` to the work order; `checkMachineConfigure` returns `ATTACH_SWITCH_HOURS = 0.5` attach and `HEADER_SWITCH_HOURS = 1` header switch over `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:431-436,514-520`). Scheduler scales productive hours by `machineWorkRateFactor(machine.condition)` and slip (`scheduler/index.ts:598-602`); `advanceWorkOrder` advances acres as `hours × areaRateAcH` (`work-orders.ts:847,863`).
- **Scheduler / Night caller.** `machineCapabilityVerdict` is the single gate used by activation and scheduler dispatch (`scheduler/index.ts:703-708,994`); Night machinery pass applies wear/breakdown to active orders (`machinery-system.ts:159-260`).
- **Persisted state + invariants.** Work order stores `machineId`, `operatorId`, `areaRateAcH`, `lastProgressHours/Tick`, `zones`; `assertStateInvariants` requires a bound machine+operator for active orders and unique bound machines (`invariants.ts:462-465,842`); `assertCoverageInvariants` checks masks (`work-orders.ts`).
- **Observation / alert.** `buildObservation` publishes proposed orders as `work_order` alerts naming `activate_work_order` with machine/operator (`lat.md/tools.md:19-24`); `get_machinery_status` reports `grounded`, `hoursUntilService`, `delivered`, `laidUp` (`machinery.ts:239-300`); `fieldDecisionProjection` reports establishment (`observe-alerts.ts:1381-1420`). No plant crop-scope mismatch is observable because no such gate fires (PP4-02).
- **Ledger / NAV settlement.** Rate/capacity errors do not themselves post cash; they change acres completed per phase and hence seed/fuel/time settlement downstream. `areaRateAcH` is not catalog-derived (PP4-03), so the 3 ac/h economic identity is not realized.

Linked findings: PP4-02, PP4-03, PP4-04, PP4-07.
