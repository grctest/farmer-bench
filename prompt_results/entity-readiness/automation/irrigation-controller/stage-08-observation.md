# Stage 8 - Observation and alerts

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Status | `get_automation_status` reports service, condition alerts and power (`src/farmbench/tools/registry/operations.ts`) | source-verified |
| Observation | `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` spread into `observe-views.ts` | source-verified |
| Next tool | advisory/power notices carry enabling tools; the irrigation execution log carries `activate_work_order` | source-verified |

## Findings

### IR-F04 - Test-only callers refuted (Low, note)

All three observation helpers have live operation/observation callers. No fix.
