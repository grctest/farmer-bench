# Stage 9 - NAV, resale and repeatability

**Verdict: Partially functional** (source-verified in part; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Capital in NAV | the purchase posts `equipment` and the automation asset lives under `extendedSystems.automationAssets`; scoring includes equipment once | source-verified |
| Maintenance in cash | annual maintenance charged on service | source-verified |
| Double counting | no structure/power bucket duplication was found: power is a separate `extendedSystems.power` and the asset is not a structure | source-verified |
| Second season | condition, service-due and rule binding persist on state | source-verified (state shape) |
| Resale | no resale path for automation assets was traced | not verified |

## Findings

- The asset is durable across seasons; resale is not established (no probe, no resale handler seen).
