# Gate 6 — Observable and actionable

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `get_field_status`/scouting, `get_machinery_status`, `get_upkeep`, market status |
| Handler | `weedManagementAlerts` (`observe-alerts.ts:2107`), `observe-views.ts:2067` stone ceiling/risk |
| Engine mutation | read-only |
| Scheduler / Night caller | notices on mutation |
| Persisted state | notices |
| Observation | stone load, ceiling, bruise risk, after-pick projection; resistance notice names `manage_sprayer` (`crop-operations.ts:1665`); projected `hoeInjuryRisk` (`observe-views.ts:2148-2161`) |
| Recovery action | named in notices |
| Buyer / disposal gate | n/a |
| Ledger / NAV | n/a |
| Exact source symbol | `weedManagementAlerts`, `observe-views.ts:2067` |
| Evidence class | source-verified |

Cause, ids and recovery are disclosed for stone and resistance. Gap: weed-pass crop injury is written but not surfaced (F13-3). Enhancement pass correction: the earlier `observe-alerts.ts:1404` citation was wrong - that line is a potato/pumpkin handling-risk alert; the weed alert owner is `weedManagementAlerts` at `observe-alerts.ts:2107`.
