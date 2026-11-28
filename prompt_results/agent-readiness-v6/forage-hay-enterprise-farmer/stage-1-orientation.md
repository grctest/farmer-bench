# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `manage_forage action=status`, `get_field_status`, `get_weather_forecast`, `get_profit_levers` resolve once. | src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries | source-verified | Pass |
| Reachable | Status is a phase-`*` read; schedule actions require a field and eligible crop. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` routes `manage_forage` to its handler; status derives from `FORAGE_CROPS` and `FORAGE_STORAGE`. | src/farmbench/engine/forage.ts#FORAGE_CROPS / #FORAGE_STORAGE | source-verified | Pass |
| Effective | Eligible crops, storage bands, windrows/lots, cure advice and alerts are published from state. | src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries | source-verified | Pass |
| Observable / recoverable | Alerts and enabling `manage_forage` tool are emitted on blocked work. | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts | source-verified | Pass |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable reads; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional. Prior status-observability gap is remediated.

## Findings touching this stage

None in current source.
