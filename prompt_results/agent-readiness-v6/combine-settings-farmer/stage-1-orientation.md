# Stage 1: Orientation

Verify crop maturity, trafficability, machine condition/delivery, settings/header state, operator qualification and work-window readiness before booking.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_field_status` (observability.ts), `get_machinery_status` (machinery.ts), `get_action_capacity` and `get_work_orders` (observe.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | machinery.ts#machineryToolEntries; observe.ts#observeToolEntries | source-verified | Pass |
| Executed | scheduler/capacity.ts#capacityResourcesForState:194 | source-verified | Pass |
| Effective | machine-capability compatibility + grounded gates | source-verified | Pass |
| Observable | get_machinery_status grounded | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_field_status` (`*`), `get_machinery_status` (`*`), `get_action_capacity` (`*`), `get_work_orders` (`*`)
- **Registration and availability predicate:** Unique observe/machinery entries with phase `*`.
- **Handler / dispatcher validation & normalization:** Read handlers call engine view builders over fleet and field state.
- **Engine mutation:** No mutation.
- **Scheduler / Night caller:** Capacity derived from live resources via `capacityResourcesForState`.
- **Persisted state and invariants:** Machine conditions and delivery state persisted and validated.
- **Observation / alert / recovery:** Work-window and readiness notices returned.
- **Ledger / NAV settlement:** No ledger/NAV effect.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
