# Stage 9 - NAV and repeatability

**Verdict: Partially functional** (source-verified in part; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Capital in NAV | `scoring.ts#automationCapitalCents` prices capital x condition once (`scoring.ts:220-231`) | source-verified |
| Maintenance | 120,000c/yr posted at the year boundary (`automation-assets.ts#chargeAutomationAnnualMaintenance`); servicing charges the same fee to restore condition | source-verified |
| Double counting | no structure/power duplication found | source-verified |
| Second season | condition, service-due, rule binding persist | source-verified (state shape) |
| Resale | `sellAutomationAsset` pays condition-scaled residual and removes the asset (`automation-assets.ts:505-572`; `sell_automation` tool) | source-verified |

## Findings

- Second-season value depends on VN-F01. Resale is implemented (corrected: the earlier "not traced" row was stale); economic viability still not established.
