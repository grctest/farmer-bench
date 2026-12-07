# Stage 9 - NAV and repeatability

**Verdict: Partially functional** (source-verified in part; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Capital in NAV | equipment posting at purchase; asset under `extendedSystems.automationAssets`; scoring includes it once | source-verified |
| Maintenance | 240,000c/yr on service | source-verified |
| Double counting | no structure/power duplication found | source-verified |
| Second season | condition, service-due and rule binding persist | source-verified (state shape) |
| Resale | no resale handler traced | not verified |

## Findings

- Resale is not established; a second season's economics depend on AS-F01 being fixed.
