# Stage 4 — Uneven zones (`rollupZoneScalars`)

**Question (prompt §3.4):** give zones very different acreage; does `rollupZoneScalars`
weight by acreage, or let a small zone dominate?

**Docs consulted:** `lat.md/spatial-realism.md#Field zones` — `FIELD_ZONES_MAX` 6, zone
acres tolerance 0.01, headland remainder; `lat.md/engine-support.md#Memory and physics` —
`planZoneOperation` scales width by `zoneAcres/field.acres`; `lat.md/engine-support.md#Zones
and spatial readers` — zone fan-out for mixed fields.

## What works (source-verified)

- `src/farmbench/engine/field-zones.ts#rollupZoneScalars` (`:254-296`) is genuinely
  acreage-weighted: `weighted()` accumulates `value * zone.acres` and divides by the sum of
  acres of zones that actually supply the value (`:258-271`), and every `progress` operation
  is weighted the same way (`:272-287`). A small zone cannot dominate. `field-zones.ts:555`
  calls it from `describeFieldZones`, which is reached from the live
  `tools/registry/advanced-systems.ts#defineManagementZonesTool:2743-2751` and from
  `createFieldZones`' reader-agreement check (`:493-501`).
- `grid-tick.ts#zoneStripsForField` (`:632-688`) allocates zone rows in proportion to acreage
  with largest-remainder rounding (`exact`/`allocation`/`byRemainder`, `:657-675`), so the
  grid zones that feed `qDayRollup` are acreage-proportional too.
- `lat.md/spatial-realism.md#Field zones` docs hold: `assertFieldZones` is called before
  commit (`field-zones.ts:492`) and `createFieldZones` is the single atomic writer of
  `zones`/`zoneSoils`/`zoneHistories` (`:517-523`).

## What is broken or missing for an agent

- **The acreage-weighted scalar rollup is computed and discarded.** `describeFieldZones`
  returns `scalars: rollupZoneScalars(zones)` (`field-zones.ts:538,555`), but:
  - `createFieldZones` uses `described` only to check `described.zoneCount === zones.length`
    (`:499-501`) — `scalars` is never read;
  - `defineManagementZonesTool` returns only `zoneCount`, `headlandAcres` and `zones`
    (`advanced-systems.ts:2755-2760`) — `scalars` is dropped from the tool result;
  - `get_management_zones` uses `describeManagementZoneSeam` (`crop-zones.ts:1618`) instead,
    which does not call `rollupZoneScalars`.
  So there is **no live consumer** of the acreage-weighted scalars, and no tool exposes
  them. This is exactly the "published helper with no caller" seam the prompt flags.
- **Zone geometry disagrees between quality and worked area.** `grid-tick.ts#zoneStripsForField`
  (`:676-685`) builds **full-width row strips** (`startCol: 0, cols: grid.cols`). Work-order
  coverage uses `work-orders.ts#coverageColumnSlices` (`:985-1009`), **column slices**
  (`{c0, c1}`), rasterized by `rasterizeOrderCoverage` (`:1018-1024`). Thus the cells that
  make a zone's quality mean are not the cells the work order marks as worked in that zone;
  even with correct acreage weighting, per-zone quality cannot be reconciled with per-zone
  coverage/progress on an uneven-zone field.
- **`sharePct` is the only weight the agent sees.** `describeFieldZones:556-561` publishes
  `sharePct` but the tools do not surface the corresponding weighted scalars, so the agent
  cannot tell whether a large low-quality zone actually pulled the field mean.

## How to fix

1. Surface `scalars` in `defineManagementZonesTool`'s `data` (e.g. `zoneScalars:
   described?.scalars`) and add a read-only `get_zone_rollup` tool that returns the
   acreage-weighted scalars plus per-zone acres/share; or, if nothing should consume them,
   delete `rollupZoneScalars` and its docs and replace with a real consumer in scoring.
2. Adopt one canonical zone layout shared by `zoneStripsForField` and
   `coverageColumnSlices` (prefer one geometry helper in `spatial/grid.ts` used by both the
   grid tick and `scheduler/work-orders.ts`), so quality zone membership and worked-zone
   membership refer to the same cells.
3. Publish `workedFraction`/`closedCells` per zone beside `sharePct` so a "small high-quality
   zone vs large low-quality zone" comparison is observable, not just implied.

**Evidence:** source-verified — `rollupZoneScalars:254-296 → describeFieldZones:528-564:555 →
defineManagementZonesTool:2751-2760 (scalars dropped)` and `createFieldZones:493-501 (only
zoneCount read)`; geometry row strips `zoneStripsForField:676-685` vs column slices
`coverageColumnSlices:985-1009`. No runtime probe.
