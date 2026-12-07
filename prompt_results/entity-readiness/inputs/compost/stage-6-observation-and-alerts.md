# Stage 6: Observation and alerts

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Status tool | `get_amendment_status` (read-only, phase `*`) returns records plus live `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`, or `UNKNOWN_FIELD` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:46-76). | source-verified |
| Alerts | `amendmentAlerts` surfaces expiry (≤30 days) and over-application, each with severity and `enablingTool` ([[../../../src/farmbench/engine/soil-amendments.ts]]:379-430), wired into the observation views ([[../../../src/farmbench/engine/observe-views.ts]]:3430). | source-verified |
| Inventory | The inventory slice and `inputMarketExtras` disclose lots and in-transit exposure ([[../../../src/farmbench/tools/registry/market-input-read.ts]]:12-27). | source-verified |
| Next tool | Over-applied/expiring alerts name `apply_soil_amendment`; unknown field names the field id. | source-verified |

## Trace

- Build: `buildObservation` via observe-views.
- Both the read tool and the alerts use the same clock and the same `isActiveAmendment`, so they cannot disagree.

## Stage verdict

**Pass.** Inventory, active effects, expiry and next tool are disclosed.
