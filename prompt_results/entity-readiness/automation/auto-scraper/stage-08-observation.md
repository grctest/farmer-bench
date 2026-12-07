# Stage 8 - Observation and alerts

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Status | `get_automation_status` reports service, condition alerts and low reserve (`src/farmbench/tools/registry/operations.ts`) | source-verified |
| Observation | `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` spread into `observe-views.ts` | source-verified |
| Next tool | advisory/power notices carry `buy_automation`/`service_automation`/`report_grid_outage` | source-verified |

## Findings

- AS-F02 (Low, note): the prompt's "test-only callers" suspicion is refuted - all three helpers are called from live operation/observation paths.
