# Stage 9 - NAV and repeatability

**Verdict: Partially functional** (source-verified in part; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Capital in NAV | equipment posting at purchase; asset under `extendedSystems.automationAssets`; scoring includes it once | source-verified |
| Maintenance | 240,000c/yr on service | source-verified |
| Double counting | no structure/power duplication found | source-verified |
| Second season | condition, service-due and rule binding persist | source-verified (state shape) |
| Resale | `sell_automation` is live: `src/farmbench/tools/registry/operations.ts:685-705` -> `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` (505-572), proceeds condition-scaled | source-verified (corrected in enhancement pass) |

## Findings

- Original: "Resale is not established; a second season's economics depend on AS-F01 being fixed." Enhancement pass: the resale half is corrected - resale is established (`sell_automation` is registered and calls `sellAutomationAsset`); the second-season economics still depend on AS-F01 being fixed. A residual Low remains: a sale credits `equipment` only by the condition-scaled proceeds, so the remaining book value of a worn asset is not written off (the ledger equipment balance can exceed the asset NAV, which reads `automationCapitalCents`).
