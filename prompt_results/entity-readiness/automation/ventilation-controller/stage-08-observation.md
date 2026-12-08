# Stage 8 - Observation and alerts

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Status | `get_automation_status` reports service/condition/power (`src/farmbench/tools/registry/operations.ts`) | source-verified |
| Observation | `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` in `observe-views.ts` | source-verified |
| Next tool | power notices map to `get_power_status` (`observe-alerts.ts:3311`); the unbound-rule advisory names `buy_automation` only in its message and has no structured mapping (NEW-02) | source-verified |

## Findings

### VN-F03 - Test-only callers refuted (Low, note)

All three helpers are called from live operation/observation paths. No fix.
