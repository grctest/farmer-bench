# Stage 1 — Orientation

Reads: `get_field_status`, `get_action_capacity`, `get_machinery_status`,
`get_contractor_market`, `manage_harvest action=status` (`M/A/E`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `manage_harvest` `src/farmbench/tools/registry/harvest-logistics.ts:21-133`; contractor market `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` |
| Reachable | Pass | source-verified | phase `M/A/E`; no hidden prerequisites for status |
| Executed | Pass | source-verified | `status` branch returns carts/crews/strawFates/alerts `harvest-logistics.ts:110-125` |
| Effective | Pass | source-verified | reads persisted seam `logisticsFor` `src/farmbench/engine/harvest-logistics.ts:65-67` |
| Observable | Pass | source-verified | alerts list from `harvestLogisticsAlerts` `harvest-logistics.ts:227-241` |
| Settled/durable | Pass | source-verified | read-only |
| Repeatable | Pass | source-verified | pure read |

## Trace

- Registration: `harvestLogisticsToolEntries` concatenated into `TOOL_REGISTRY`
  (`src/farmbench/tools/registry.ts`).
- Handler: inline invoke, `action` switch.
- Engine mutation: none for `status`.
- Scheduler/Night caller: none.
- Persisted state: `extendedSystems.harvestLogistics`
  (`src/farmbench/engine/harvest-logistics.ts:43-53`).
- Observation: alerts projected via `src/farmbench/engine/observe-views.ts:3423`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`.

Stage verdict: **fully functional** (source-verified).
