# Stage 3 — Work enabled, crop scope and compatibility

**Stage verdict: Fully functional.** Evidence: source-verified.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| `[sugar_beet]` enforced at activation despite caller labels | `tools/registry-work-order-activation.ts` lines 1355–1376: a bound specialist/header harvest implement that fails `harvestImplementCoversCrop` → `IMPLEMENT_INCOMPATIBLE` with `enablingTool:'configure_machine'`; line 1421–1434 header path uses `headerCoversCrop`; lines 1435–1460 root harvest requires an owned scoped lifter or bound header with `enablingTool:'buy_machine'` | source-verified |
| `checkMachineConfigure` power/capability/mount | `engine/machinery.ts#checkMachineConfigure` (849–981): `IMPLEMENT_INCOMPATIBLE` when power < `required_power_hp`, when capabilities lack `operation`, or when a `mount:combine` header is fitted to a non-combine | source-verified |
| 0.5 h attach, 8 kph travel | `ATTACH_SWITCH_HOURS = 0.5` (778), `HEADER_SWITCH_HOURS = 1`, `SWITCH_TRAVEL_KMH = 8` (783), `#travelSpeedKphFor` (807); `checkMachineConfigure` returns `switchHours`/`switchKm` | source-verified |
| 2.5 ac/h from catalog | `tools/registry-work-orders.ts` lines 696–707: `publishedRate = catalogAcresPerHour` overrides physics plan when positive; `engine/scheduler/index.ts:1109–1115` multiplies productive hours by `machineWorkRateFactor(condition)` × operator slip | source-verified |
| Operator qualification/crew binding | `machineTierAllowedFor` at acquisition; scheduler capacity/availability reads persisted operator skill; unqualified/over-hours orders queue with an actionable path | source-verified (runtime not re-probed) |
| Committed / leased-out / grounded / laid-up set cannot double-book | `#buy_machine` `DUPLICATE_EQUIPMENT`; `#sell_machine` `MACHINE_IN_USE` via `boundMachineIds`/`orderHoldsMachine`; activation refuses `MACHINE_OUT_OF_SERVICE` (grounded, `enablingTool:'repair_machine'`) and `MACHINE_LAID_UP` (`enablingTool:'unlay_machine'`) | source-verified |

`headerCoversCrop` live callers: `registry-work-order-activation.ts`, `registry/machinery-configure.ts`, `registry/machinery/hire-contractor.ts`, `engine/scheduler/machine-capability.ts#harvestImplementCoversCrop` — the same predicate is shared by activation, dispatch and contractor hiring, so no caller label can override scope.

## Complete loop trace

Exposed: `configure_machine`, activation, scheduler all provider-visible/registered. ✅ Reachable: scope gate reads catalog `crop_scope`/`capabilities`, not caller arguments; tractor must have ≥200 hp (`assertNoOrphanImplements` guarantees such a tractor exists in catalog). ✅ Executed: activation returns specific `IMPLEMENT_INCOMPATIBLE` on wrong crop; switch hours/km charged through `checkMachineConfigure`/scheduler. ✅ Effective: only a scoped set binds to a sugar-beet lift; a wrong-field order is refused before work, and an unscoped harvester at settlement takes a 6% `lifterBreakagePct` scope-reject (stage 10). ✅ Observable/recoverable: every refusal carries `enablingTool` (`configure_machine`/`buy_machine`/`repair_machine`/`unlay_machine`). ✅ Settled/durable: machine stamps (`attachmentId`, `headerId`, `configure`) persisted; invariants check install seams. ✅ Repeatable: idempotent config and guard paths fail safely. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `registry-work-order-activation.ts:1355–1460` | scoped-lifter/header gate at activation | source-verified |
| `machinery.ts#checkMachineConfigure` | hp/capability/mount validation + 0.5 h / 8 kph | source-verified |
| `machinery.ts#headerCoversCrop` + callers | shared crop-scope predicate | source-verified |
| `registry-work-orders.ts:696–707` | 2.5 ac/h published rate authoritative | source-verified |
| `scheduler/index.ts:1109–1115` | condition/slip scale productive hours | source-verified |
| `equipment.ts#assertNoOrphanImplements` | a ≥200 hp tractor exists | source-verified |

## Findings

None in this stage. Note: `working_speed_kph` is null for this set, so the 2.5 ac/h is the catalog-published rate rather than a width×speed derivation; the 3 m width is still published for transport/planning. This is authoritative-by-design, not a defect.
