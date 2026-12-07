# Gate 6 — Observable and actionable

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `get_field_status`/scouting, `get_machinery_status`, `get_upkeep`, market status |
| Handler | `weedManagementAlerts` (`observe-alerts.ts:1404`), `observe-views.ts:2067` stone ceiling/risk |
| Engine mutation | read-only |
| Scheduler / Night caller | notices on mutation |
| Persisted state | notices |
| Observation | stone load, ceiling, bruise risk, after-pick projection; resistance notice names `manage_sprayer` (`crop-operations.ts:1665`) |
| Recovery action | named in notices |
| Buyer / disposal gate | n/a |
| Ledger / NAV | n/a |
| Exact source symbol | `weedManagementAlerts`, `observe-views.ts:2067` |
| Evidence class | source-verified |

Cause, ids and recovery are disclosed for stone and resistance. Gap: weed-pass crop injury is written but not surfaced (F13-3).
