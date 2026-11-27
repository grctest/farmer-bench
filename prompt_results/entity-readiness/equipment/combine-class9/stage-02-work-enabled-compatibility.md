# Stage 2 — Work enabled and compatibility (power, mount, headers/options)

Verdict: **Partially functional**. Capability gating and header crop-scope refusal are wired, but the advertised 420 bu grain tank has no persisted state and the priced 18% mismatch loss is unreachable because the gate rejects earlier.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| Combine carries `harvest`/`unload_grain`/`transport_machine`, 420 bu tank | Catalog: confirmed; runtime unload: **not implemented** | source-verified | `catalog/data/equipment.json:233,238`; no `grainTank*` state anywhere in `engine/` or `tools/` | Exposed (capability) / Effective (tank) |
| `checkMachineConfigure` validates power, capability and switch time/distance | Confirmed | source-verified | `engine/machinery.ts:463-524`; called at `tools/registry/machinery-configure.ts:143-160` | Executed |
| `headerCoversCrop` crop-scope gate at configure and activation | Confirmed | source-verified | `engine/machinery.ts:527-532`; `tools/registry/machinery-configure.ts:120-138`; `engine/scheduler/machine-capability.ts:142-218`; `tools/registry-work-order-activation.ts:820-850` | Effective |
| Mismatched header yields 18% `headerMismatchOutcome` loss | **Not as advertised** — mismatch is refused with `IMPLEMENT_INCOMPATIBLE`; the 18% branch is dead on public paths | source-verified | `engine/harvest.ts:263-294`, `:309-324`; `tools/registry-work-order-harvest.ts:144`; `engine/crop-completion.ts:1161` | Effective (fails closed, different behavior) |
| Header switching costs 1 h with 8 kph switch travel | Partial — hours computed, only distance charged | source-verified | `engine/machinery.ts:431-436,514-523`; `tools/registry/machinery-configure.ts:366-391` | Effective |
| Matched header produces persisted grain inventory via `harvestToInventory` | Confirmed | source-verified | `engine/crop-completion.ts:1152-1166`; `engine/harvest.ts:418-476` | Effective |
| Larger tank buffers longer before unload | **Not implemented** — no tank fill/drain state or gate | source-verified | no `grainTank*` symbol in `src/farmbench/engine` or `src/farmbench/tools` | Effective (CC9-002) |

## Full trace

**Public tool / action + exact schema.** `configure_machine` (`tools/registry/machinery-configure.ts:19-425`, action `configure`, phase `M/A/E`) with schema keys `machineId`, `attachmentId`, `headerId`, `cropId`, `operation`, `options`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa` (`tools/input-schema-fallbacks.json` → `tools/registry.ts:243-256`). `harvest_field` / work-order creation carries `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` and `headerId` (`tools/registry-work-order-harvest.ts:160-228`).

**Registration / availability predicate.** Single `configureMachineToolEntry` spliced into `machineryToolEntries` at `tools/registry/machinery.ts:679`; work-order variants registered once in `tools/registry.ts:133-135`. All provider-visible; no phase lock beyond `M/A/E`.

**Handler → engine mutation.** `configure_machine` resolves catalog records (`:68-138`), runs `checkMachineConfigure` (`:143-160`), validates options against stamped attachment capability (`:171-242`), stamps `headerId`/`configure.headerId` (`:315-334`), posts option price once (`:339-359`), and adds `switchKm` to a bound order's distance (`:366-391`). It does **not** deduct `switchHours` from the order.

**Scheduler / Night caller.** Header scope is re-checked at activation by `activate_work_order` (`tools/registry-work-order-activation.ts:820-850`) via the shared `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-220`), which also enforces out-of-service, grounded and delivered predicates (`:74-104`). The 18% `headerMismatchOutcome` is used only to populate `mismatchLossPct` in the rejection payload (`:183-199`); no lot is minted. `harvestToInventory`'s `headerMismatch` branch (`engine/harvest.ts:430-437`) is only reached when `effectData.headerMismatch === true` (`engine/crop-completion.ts:1161`), which the order-creation gate `headerMismatchAtOrder` (`tools/registry-work-order-harvest.ts:144`) prevents.

**Persisted state + invariants.** `machine.headerId` / `configure.headerId` validated as bounded IDs at `engine/state/invariants-foundation.ts:270-272`; `combineSettings` bounds at `:324-346`; work order must bind machine+operator at `engine/state/invariants.ts:462-465`.

**Observation / alert.** `get_machinery_status` returns `attachmentId`, `headerId`, `switchHours`, `switchKm` and `IMPLEMENT_INCOMPATIBLE` rejection with reason (`tools/registry/machinery.ts:289-290`; `tools/registry/machinery-configure.ts:154-159`).

**Ledger / NAV settlement.** Matched-header harvest mints `L-<order.id>` via `harvestToInventory` with integer quantity/value (`engine/harvest.ts:434-459`) and posts sale value at downstream settlement; option price posts `equipment`/`cash` (`tools/registry/machinery-configure.ts:340-358`). No 18% dockage reaches cash because that branch is unreachable.

**Exact source symbols.** `catalog/data/equipment.json:233,238`; `engine/machinery.ts:431-436,463-532`; `tools/registry/machinery-configure.ts:19-425`; `engine/scheduler/machine-capability.ts:68-220`; `tools/registry-work-order-harvest.ts:144,160-228`; `engine/harvest.ts:263-324,418-476`; `engine/crop-completion.ts:1152-1166`.

**Evidence class.** `source-verified` throughout; catalog values `committed-artifact`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✗ (no tank buffer/unload; 18% loss path dead; switch hour uncharged — CC9-002, CC9-005, CC9-006) · Observable+recoverable ✗ (no tank-full alert enabling `unload_grain`) · Settled+durable ✓ for minted lots · Repeatable ✓.
