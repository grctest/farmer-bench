# Stage 1: Orientation

Verify harvest readiness, real scheduler slots, cart/crew records, regional capacity and alerts without assuming advisory records consume capacity.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_field_status` (observability.ts), `get_action_capacity` (observe.ts), `get_machinery_status` (machinery.ts), `get_contractor_market` (machinery.ts), `manage_harvest action=status` (harvest-logistics.ts `field_work/M/A/E`).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | harvest-logistics.ts#harvestLogisticsToolEntries:25; machinery.ts#machineryToolEntries | source-verified | Pass |
| Executed | capacityResourcesForState→scheduler/capacity.ts:194 | source-verified | Pass |
| Effective | contractorWeekQuote→observe-views.ts:3151+ | source-verified | Pass |
| Observable | manage_harvest status carts/crews/strawFates | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_field_status` (`*`), `get_action_capacity` (`*`), `get_machinery_status` (`*`), `get_contractor_market` (`*`), `manage_harvest action=status` (M/A/E)
- **Registration and availability predicate:** One `manage_harvest` entry with action aliases; read tools phase `*`.
- **Handler / dispatcher validation & normalization:** Status branch reads persisted logistics records via `logisticsFor`.
- **Engine mutation:** No mutation in status branch.
- **Scheduler / Night caller:** Capacity derived from real resources (`capacityResourcesForState`).
- **Persisted state and invariants:** `assertHarvestLogisticsState` live at invariants.ts:168.
- **Observation / alert / recovery:** Alerts and enabling tools returned.
- **Ledger / NAV settlement:** No cash effect from status.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
