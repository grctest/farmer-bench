# Stage 9 — Drainage interaction

**Verdict: Fully functional.** Drainage competes for the same soil-water pool the right irrigates.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Effective coefficient | condition/outlet/asset derates | `engine/tile-drainage.ts:185` | source-verified |
| Daily drainage | over excess and hours | `engine/tile-drainage.ts:206` | source-verified |
| Field drain | Night weather pass | `engine/tile-drainage.ts:229`; `engine/agronomy-field-weather.ts:315` | source-verified |
| Waterlogging factor | uses trafficability gain | `engine/tile-drainage.ts:281`, `:293` | source-verified |
| Outlet control/block | `manage_water_ops` `outlet`/`block`/`unblock` | `engine/water-operations.ts:637`; `engine/tile-drainage.ts:171`; `tools/registry/water-operations.ts:248`, `:271` | source-verified |

## Trace

Irrigation raises `soil.waterMm`; the Night drainage pass lowers it by the effective coefficient. A blocked outlet (×0.25) or blowout (×0.15) keeps the field wetter after the same irrigation, so the two compound rather than cancel. Drainage state is persisted on `field.drainage`; no ledger entry.
