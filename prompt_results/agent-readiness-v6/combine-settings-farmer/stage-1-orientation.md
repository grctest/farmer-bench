# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | What it exposes |
|---|---|---|---|
| `get_field_status` | `*` | `src/farmbench/tools/registry/observability.ts:500` | stand/stage, predicted harvest moisture, work windows, trafficability context, field history (`observability.ts:1095-1125`) |
| `get_machinery_status` | `*` | `src/farmbench/tools/registry/machinery.ts:655` | machines, condition, delivery, grounded/out-of-service, cold-start risk (`machinery.ts:770`) |
| `get_action_capacity` | `*` | `src/farmbench/tools/registry/scheduler.ts:192` | per-operation capacity/resource availability |
| `get_work_orders` | `*` | `src/farmbench/tools/registry/observe.ts:446` | order status, bindings, paused reasons |

All four are read-only and phase-free; none has a prerequisite
(`src/farmbench/tools/registry.ts:955-982`).

## Settings/header/operator readiness visible before booking

- Machine condition and out-of-service: `machinery-system.ts` fields surfaced by
  `get_machinery_status`; the scheduler filters `condition > 0`,
  `!outOfService`, `!machineGrounded`, delivered (`registry-work-order-zones.ts:286-295`).
- Combine settings persisted on the machine: `machine.combineSettings`
  (`machinery-system.ts:1560-1570`).
- Header state: `machine.headerId` / catalog crop scope via
  `headerMismatchAtOrder` (`src/farmbench/engine/harvest.ts:483-505`).
- Operator qualification: `operatorQualifiedForOperation`
  (`src/farmbench/engine/scheduler/index.ts:933-955` pauses when unqualified).
- Work-window readiness: `assessWorkWindow` / `workWindowAlerts`
  (`src/farmbench/engine/work-windows.ts`), `workWindowGateForOrder`
  (`work-windows.ts:340`, called at `registry-work-orders.ts:653`).

## Stage verdict

**Fully functional (source-verified).** Every readiness fact the persona needs
before booking is exposed by a phase-free read, and the scheduler re-checks
operator qualification and trafficability while the order runs.
