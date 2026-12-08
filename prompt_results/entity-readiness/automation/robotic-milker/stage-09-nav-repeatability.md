# Stage 9 - NAV, resale and repeatability

**Verdict: Fully functional** (source-verified; not runtime-probed). Enhancement pass: original verdict was Partially functional; resale is now live.

| Gate | Evidence | Class |
|---|---|---|
| Capital in NAV | the purchase posts `equipment` and the automation asset lives under `extendedSystems.automationAssets`; the automation residual is its own NAV bucket (`scoring.ts:221-231`, `:608`, `:1131`), not double-counted with machinery (`:574-577`) | source-verified |
| Maintenance in cash | annual maintenance charged on service | source-verified |
| Double counting | no structure/power bucket duplication was found: power is a separate `extendedSystems.power` and the asset is not a structure | source-verified |
| Second season | condition, service-due and rule binding persist on state | source-verified (state shape) |
| Resale | `sell_automation` (`operations.ts:685-696`) -> `sellAutomationAsset` (`automation-assets.ts:505-569`), proceeds at condition-scaled capital | source-verified |

## Findings

- The asset is durable across seasons; the earlier "no resale handler seen" is stale - resale is exposed and posts cash/equipment once.
