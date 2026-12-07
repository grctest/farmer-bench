# Stage 9 — Drainage interaction

**Verdict: Fully functional.** Drainage removes from the same soil-water pool irrigation fills.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Effective coefficient | condition/outlet/asset derates (blowout ×0.15, blocked ×0.25) | `engine/tile-drainage.ts:185` | source-verified |
| Daily drainage | capacity over excess and hours | `engine/tile-drainage.ts:206` | source-verified |
| Field drain | Night field-weather pass | `engine/tile-drainage.ts:229`; `engine/agronomy-field-weather.ts:315` | source-verified |
| Waterlogging factor | uses trafficability gain | `engine/tile-drainage.ts:293` | source-verified |
| Trafficability gain | live via `:281`, `:420`, `:765` | `engine/tile-drainage.ts:368` | source-verified |
| Outlet control | `manage_water_ops` action `outlet` | `engine/water-operations.ts:637`; `tools/registry/water-operations.ts:248` | source-verified |
| Block/unblock | `setOutletBlocked` | `engine/tile-drainage.ts:171`; `tools/registry/water-operations.ts:271` | source-verified |

## Trace

Irrigation raises `field.soil.waterMm`; the Night drainage pass lowers it by the drainage coefficient, which a blocked outlet cuts to a quarter. So an over-irrigated, blocked field stays saturated (compounding), not neutralised. State persists on `field.drainage`; no ledger entry.
