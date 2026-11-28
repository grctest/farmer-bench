# Stage 9 — Observation and alerts

**Verdict: Fully functional.** Source-verified; runtime not re-probed. AF-02 is a doc correction, not a code defect.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_automation_status`/`get_power_status` disclose condition, load, rule, due service | `tools/registry/operations.ts:954-955/:1034` | source-verified |
| `buildObservation` includes condition/service alerts | `observe.ts:2377`, `observe-views.ts:2954` | source-verified |
| Observation helpers have live callers (not test-only) | `automation-assets.ts:513/:566` called by `operations.ts:954-955`, `observe-views.ts:2954` | source-verified |
| `lowGeneratorReserveAlert` live caller | `power-system.ts:605`, `observe-views.ts:2915` | source-verified |

## Full trace

- **Public tool/schema:** `get_automation_status`, `get_power_status`, `get_observation`.
- **Registration/availability:** status tools provider-visible.
- **Handler:** status reads asset condition/load/rule/last execution; alerts from helpers.
- **Engine mutation:** none (read path).
- **Scheduler/Night:** alerts refreshed each tick.
- **Persisted state/invariants:** asset state; `state/invariants.ts:104`.
- **Observation/alert:** condition ≤10 and low generator reserve alerts name next tools.
- **Ledger/NAV:** no cash post.
- **Exact symbols:** `automationServiceObservation` `automation-assets.ts:513`; `automationAssetConditionAlerts` `:566`; `lowGeneratorReserveAlert` `power-system.ts:605`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Status/observation disclose all required fields (pass). "Test-only callers" claim refuted (AF-02, doc). Next enabling tool named (pass).
