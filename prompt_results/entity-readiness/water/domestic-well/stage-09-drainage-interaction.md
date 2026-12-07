# Stage 9 — Drainage interaction

**Verdict: Fully functional.** Drainage changes the same field soil-water state that irrigation changes, so over-irrigation and blocked drainage compound.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Effective coefficient | condition × outlet × asset derates (blowout ×0.15, blocked ×0.25) | `engine/tile-drainage.ts:185` | source-verified |
| Daily drainage | capacity over excess mm and hours | `engine/tile-drainage.ts:206` | source-verified |
| Field soil-water drain | called from the Night field-weather pass | `engine/tile-drainage.ts:229`; `engine/agronomy-field-weather.ts:315` | source-verified |
| Waterlogging factor | relief share of drained water, uses `drainageTrafficabilityGain` | `engine/tile-drainage.ts:281`, `:293` | source-verified |
| Trafficability gain | live via `drainedWaterloggingFactor` and `drainageNightEffects` | `engine/tile-drainage.ts:368`, `:420`, `:765` | source-verified |
| Outlet control | `manage_water_ops` action `outlet` → `setDrainageOutlet` | `engine/water-operations.ts:637`; `tools/registry/water-operations.ts:248-270` | source-verified |
| Outlet block | `manage_water_ops` action `block`/`unblock` → `setOutletBlocked` | `engine/tile-drainage.ts:171`; `tools/registry/water-operations.ts:271-309` | source-verified |
| Grid cell drainage | spatial tick uses the same coefficient | `engine/spatial/grid-tick.ts:644` | source-verified |

## Trace

Irrigation raises `field.soil.waterMm` (stage 5). The Night drainage pass removes water down to the drainage coefficient and the excess above field capacity; a blocked outlet multiplies the coefficient by 0.25 and a blowout by 0.15, so a blocked tile keeps the field wetter after the same irrigation pass instead of cancelling it. Outlet mode and blocked state are persisted on `field.drainage` and readable from status. No ledger entry is created by drainage itself.
