# Stage 1: orientation (spray-ticket writer, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field` | observability registry (`tools/registry/observability.ts:114-115` imports `sprayStopBreach`/`weatherForSprayStop`; read at `:2554-2556`) | read-only | source-verified |
| Reachable | active-domain field-work / observation entries | `providerVisibleTools`, `availableToolsForState`, `TOOL_REGISTRY` in `tools/registry.ts` | phase M/A/E tools | source-verified |
| Observable | stop status before booking | `weatherForSprayStop` (`engine/spray-ticket-terms.ts:226`) + `sprayStopBreach` (`:241`) feed the readout | alerts name enabling tools | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `get_field_status`/`get_spray_stop_status`/`scout_field` are registered in the field-work and observability groups and return crop stage, trafficability, wind/rain, buffers and neighbours before booking. `get_spray_stop_status` derives weather live from `weatherForSprayStop` (`spray-ticket-terms.ts:226`) and evaluates `sprayStopBreach` (`:241`), so stop inputs are genuinely observable before a ticket is written. The gap is not visibility but consequence timing: the same weather is re-read at completion (`crop-operations.ts:860-868`) rather than being a pre-booking gate (T-02). No inventory/cash mutation occurs at this stage, and no invariant is at risk.

Finding links: [T-02](../findings-and-fixes.md#t-02--stop-breach-consequences-are-discovered-at-completion-rather-than-before-execution).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) T-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`. Historical stage analysis above is retained; no runtime probe was run.
