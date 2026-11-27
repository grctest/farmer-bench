# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_field_status (*), get_machinery_status (*), get_action_capacity (*), get_work_orders (*): verify crop maturity, trafficability, machine condition/delivery, settings/header state, operator qualification and work-window readiness before booking.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observability.ts#get_field_status; src/farmbench/tools/registry/machinery.ts#get_machinery_status; src/farmbench/tools/registry/workforce.ts / scheduler reads` | status tools registered | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | field/machine/worker/order ids admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation for reads | source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` | reads persisted fleet state | source-verified |
| Engine mutation | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | capacity derived from fleet/payroll state | source-verified |
| Scheduler / Night caller | `N/A — read-only orientation` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/types.ts#FarmState` | field/machinery/workOrders persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | work-order and capacity observations surfaced | source-verified |
| Ledger / NAV / scoring | `N/A — no posting on reads` | orientation is non-settling | source-verified |

## Positive path

Status tools expose crop maturity, trafficability, machine condition/readyTick, settings/header and work-order readiness before a harvest order is booked.

## Negative / guard path

No runtime proof of readiness; source shows capacity excludes grounded/undelivered machines.

## Exact citations

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- `src/farmbench/engine/machinery.ts#machineGrounded`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
