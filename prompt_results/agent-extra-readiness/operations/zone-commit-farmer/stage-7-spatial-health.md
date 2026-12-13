# Stage 7 - Spatial health

Does the committed zone change spatial health as documented, once only?

## What works

- D/E zone commits write zone-level agronomy: plant/harvest/terminate/fertilize/spray/irrigate are applied per zone through `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:747-1490`), including zone stands, `zoneSoils`, harvest lots, history mirrors and nutrient export.
- Spatial nutrient and spray health are bounded by the spatial kernels documented in `lat.md/engine-support.md#Zone commits and spatial health` (`N_BURN_RATIO_TRIGGER`, the P/K ratio, spray-damage cap, pest spillover cap), and `applyGridTickToState` advances the live grid each tick (`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`).
- The commit bit is written together with the effect on the order (stage 4), so a paused/resumed order keeps its done zones.
- `notifyZoneCommits` dirties the roll-up cache so the next spatial read recomputes once and then hits (`src/farmbench/engine/scheduler/index.ts:1163-1168`).

## What is broken or missing

- **`FB-06-01` (High):** the spatial health written into `zoneFieldState` survives (fields are carried), but the inventory side of the same commit does not. So "spatial health once" holds while "harvest settlement once" fails in the same call.
- **`FB-06-02` (Low):** D/E idempotency is caller-dependent (no committedZones guard inside `applyZoneDECommit` except `plant`'s stand check), so a replay would double-apply spatial effects such as nutrient export or spray damage.
- The per-zone spatial effect is not reported back to the agent (no before/after in the `ZONE_COMPLETE` event, no zone-level soil observation in the compact view).

## How to fix

- Fix the reconciliation and the replay guard (stages 3-4).
- Emit the zone's spatial deltas (soil N/P/K, spray injury, stand status) in the `ZONE_COMPLETE` event or a zone audit record so the agent can see what the commit did.

## Evidence

- `src/farmbench/engine/crop-zone-commit.ts:747-1490`; `src/farmbench/engine/scheduler/index.ts:1153-1168`; `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`.
- `lat.md/engine-support.md#Zone commits and spatial health`.
- Runtime: not re-probed.
