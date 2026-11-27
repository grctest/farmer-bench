# Stage 9 — Observation and alerts

**Verdict: Fully functional.** The helpers cited as test-only have live tool/observation callers. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_automation_status` exposes condition/service/load/rule/last execution | `tools/registry/operations.ts:922-960` | source-verified |
| `automationServiceObservation` live caller | `operations.ts:954`, `engine/observe-views.ts` | source-verified |
| `automationAssetConditionAlerts` live caller | `operations.ts:955`, `observe-views.ts:2905` | source-verified |
| `lowGeneratorReserveAlert` live caller | `observe-views.ts:2866` | source-verified |
| `buildObservation` publishes alerts | `engine/observe.ts`, `engine/observe-views.ts` | source-verified |

## Full trace

- **Public tool / exact schema.** `get_automation_status`, `get_power_status`.
- **Handler.** Read-only aggregation of asset state and alerts; `nextServiceCostCents` and `serviceDueDay` derived from profile.
- **Night caller.** None for read helpers.
- **State + invariants.** Derived from persisted state.
- **Observation / alert.** Condition/service/power alerts name the next enabling tool.
- **Ledger / NAV.** No posting.
- **Exact source symbols.** `automationServiceObservation` `automation-assets.ts:513`; `automationAssetConditionAlerts` `:566`; `lowGeneratorReserveAlert` `power-system.ts:605`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **AF-02 (Medium):** the brief's "appear to have test-only callers" is refuted — live callers exist in `operations.ts` and `observe-views.ts`. No action needed except doc correction.
- Agent can see condition, load, rule, last execution and next tool. Pass.
