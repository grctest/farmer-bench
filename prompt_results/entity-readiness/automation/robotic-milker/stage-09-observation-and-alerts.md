# Stage 9 — Observation and alerts

**Verdict: Fully functional.** Status and observation helpers have live callers (brief's "test-only" claim refuted). Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_automation_status` exposes condition/service/load | `tools/registry/operations.ts:922-960` | source-verified |
| Service/condition alerts live callers | `operations.ts:954-955`, `observe-views.ts:2905` | source-verified |
| `lowGeneratorReserveAlert` live caller | `observe-views.ts:2866` | source-verified |
| `buildObservation` publishes dairy/automation state | `engine/observe.ts`, `engine/observe-views.ts` | source-verified |

## Full trace

- **Public tool / exact schema.** `get_automation_status`, `get_power_status`, `get_observation`.
- **Handler.** Read-only aggregation; no caller-supplied condition.
- **Night caller.** None for read helpers.
- **State + invariants.** Derived from persisted assets/rules.
- **Observation / alert.** Alerts name `buy_automation`, `service_automation`, `report_grid_outage`.
- **Ledger / NAV.** No posting.
- **Exact source symbols.** `automationServiceObservation` `automation-assets.ts:513`; `automationAssetConditionAlerts` `:566`; `lowGeneratorReserveAlert` `power-system.ts:605`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Same refutation as AF-02: helpers are not test-only. Pass.
