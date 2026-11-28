# Stage 2: Work enabled and compatibility — Baler + hay equipment

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `baler_hay_equipment`, baler, tier T1, operation(s) `bale_straw + bale_forage`, 75 hp tractor, 1.5 m, width-derived (acres_per_hour null), 7 days lead, 3,500,000¢ new / 1,837,500¢ used / 78,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `configure_machine` exposes attachment switching; `machineryToolEntries` publishes `baler_hay_equipment` capabilities bale_straw + bale_forage with a `required_power_hp` of 75 hp. | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry; src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Reachable | `checkMachineConfigure` refuses a power unit below 75 hp with `IMPLEMENT_INCOMPATIBLE`; a tractor-mounted implement cannot power its own order (`NO_CAPABLE_EQUIPMENT`). | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701-794; src/farmbench/engine/scheduler/machine-capability.ts:460-480,569-583` | source-verified |
| Executed | Attach/switch time `ATTACH_SWITCH_HOURS` = 0.5 h and `SWITCH_TRAVEL_KMH` = 8 accrue on the bound order; work-order activation binds or queues with `enablingTool: configure_machine`. | `src/farmbench/engine/machinery.ts:633-639; src/farmbench/tools/registry-work-orders.ts:2116-2165` | source-verified |
| Effective | No second shadow registration for the operation; capability and horsepower are read from the catalog row, never caller labels. | `src/farmbench/catalog/equipment.ts#assertOperationCoverage:269-290` | source-verified |
| Observable/recoverable | Rejection codes `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT` are specific, non-destructive and name `configure_machine`. | `src/farmbench/tools/registry-work-orders.ts:2130-2165` | source-verified |
| Settled/durable | Switch hours feed operator-hours and engine-hour accrual; no stand or cash is created on a refused bind. | `src/farmbench/engine/machinery-system.ts#createMachinerySystem:267-429` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

No open finding is attributed to this stage by the re-audit; shared cross-stage findings are listed in `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.
