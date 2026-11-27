# Verification — field zones
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Evidence classes
- **source-verified:** direct reads of current `src/farmbench/**`.- **committed-artifact:** catalog JSON / README / CHANGELOG read from disk.- **runtime-probed:** none — no dispatcher probe, `bun test`, `bun run check`, or live model provider.- **historical:** dated audit packs and CHANGELOG used only to locate probes.
## Entity-specific verification
- `FIELD_ZONES_MIN=1`, `FIELD_ZONES_MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`, `ZONE_YIELD_POTENTIAL_MAX=200`, `ZONE_ACRES_TOLERANCE=0.01` at `engine/field-zones.ts:27-36` (source-verified).- `fieldZonesYieldFactor` and `rollupZoneScalars` are called only in `describeManagementZoneSeam` (field-zones.ts:543-544); no yield/scoring consumer found (F-05).- `zoneWorkOrderSlice` (observe-views.ts:2692) and `checkZoneSprayBlocks` (work-order-label-checks.ts:506) are live; blocking reasons are PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED.
## Boundaries
- No runtime success is claimed; dispatcher reachability and a fixed-seed 365-day terminal state are not re-probed.
