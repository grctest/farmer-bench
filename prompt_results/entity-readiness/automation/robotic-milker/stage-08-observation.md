# Stage 8 - Observation and alerts

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Status tool | `get_automation_status` reports service, condition alerts and power reserve (`src/farmbench/tools/registry/operations.ts`) | source-verified |
| Observation | `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` are spread into `observe-views.ts` | source-verified |
| Next tool | advisory/power notices carry the enabling tool | source-verified |

## Findings

### RM-F03 - "Test-only callers" suspicion is refuted (Low, note only)

The prompt asks to confirm or refute that `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` have test-only callers. They are called from live operation and observation paths (`operations.ts`, `observe-views.ts`). No fix.
