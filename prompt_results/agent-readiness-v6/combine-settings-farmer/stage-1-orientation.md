# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `observability.ts#get_field_status`, `#get_machinery_status`, `#get_action_capacity`, `#get_work_orders` | one entry each, `*` | source-verified |
| Reachable | `registry.ts#availableToolsForState` | field/machine keys admitted | source-verified |
| Executed | `dispatcher.ts:1291` → read handlers | read-only | source-verified |
| Effective | `engine/machinery.ts#machineGrounded:578`; `scheduler/capacity.ts` | condition/readiness visible | source-verified |
| Observable | `buildObservation` | work-window alerts | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Reads disclose crop maturity, trafficability, machine condition, settings/header records, operator qualification and work-window readiness. No finding.
