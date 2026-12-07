# Findings and fixes — 12 zone strip geometry

Fixed setup: seed 42, standard diversified farm, 365 days; runtime not re-probed. Each finding
cites a file/symbol pair and its live-caller chain.

## Critical

None.

## High

None.

## Medium

None.

## Low

### F12-01 Remainder goes to largest fraction, not the last zone
- **Severity:** Low (documentation/expectation)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (`:379-394`)
- **Why:** The audit prompt's stage 3 expects the final zone to absorb the rounding remainder;
  the implementation distributes it by largest fractional remainder (ties by index). This is the
  documented rule (`lat.md/spatial-realism.md#Field zones`, "largest-remainder rounding") and no
  cell is dropped or duplicated, so the implementation is correct and the prompt assumption is
  the outlier.
- **Exact fix:** none to code; record the actual rule in the readiness notes.
- **Positive regression scenario:** zones 70/30 over 10 rows yield 7/3.
- **Negative regression scenario:** zones summing to less than the field still leave tail rows as headland.

### F12-02 Zero-row zone is neutral but still acre-weighted in the field mean
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`
  (`:1208-1217`), `src/farmbench/engine/spatial/layers.ts#zoneMean` (`:188-211`)
- **Why:** An empty zone means 1, but `weightedQualitySum += mean * zoneAcres` still includes its
  acres, so a tiny low-quality zone (rounded to zero rows) pulls the field mean up toward 1
  rather than being omitted. `zoneMean` (moisture) is unaffected because it has no acre
  weighting.
- **Exact fix:** for zones with zero cells, exclude their acres from `totalZoneAcres` (or
  redistribute), so a zero-row zone is truly neutral.
- **Positive regression scenario:** a 1-acre zone with zero rows in a 100-acre field does not
  move the field mean.
- **Negative regression scenario:** a normal zone still contributes proportionally.

### F12-03 Zone acres are clamped per zone but the total is not validated
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts#zoneStripsForField` (`:363-375`)
- **Why:** Each weight is `min(fieldAcres, zone.acres)`; if zones overlap or sum above field
  acres, `usableRows` is capped at `rows` and the excess is silently compressed into the field
  rather than flagged. `assertFieldZones` guards at creation (`field-zones.ts`), but this helper
  can be called with arbitrary zones (e.g. management zones).
- **Exact fix:** assert `weightTotal <= fieldAcres + ZONE_ACRES_TOLERANCE` and throw otherwise.
- **Positive regression scenario:** over-total zones raise an error.
- **Negative regression scenario:** valid zones unchanged.

### F12-04 No strip-indexed hash on a zone pass
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid.ts#hashCells` (`:295-355`), `grid-tick.ts#refreshChecksum` (`:496-503`)
- **Why:** `hashCells` supports an optional `chunkIds` subset but the grid tick hashes the whole
  grid; zone-commit invalidation is only the rollup cache version. A mis-weighted strip is
  therefore not detectable by a digest, only by inspecting `get_grid_status` strips/means.
- **Exact fix:** optionally hash strip cells per zone for a per-zone digest in `get_grid_status`.
- **Positive regression scenario:** changing one strip row changes the zone digest.
- **Negative regression scenario:** stable geometry yields a stable digest.

### F12-05 `zoneMean` is observability-only
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `layers.ts#zoneMean` (`:189`), `parallel/rollup-cache.ts:153`,
  `tools/registry/grid.ts:71-78`
- **Why:** Its only chain is `cachedZoneMean` ← `get_grid_status`. Night quality means use
  `qDayRollup` on strips built in `closeNightChunks`. This is fine but means `zoneMean` is not
  part of settlement.
- **Exact fix:** none required; document the split.
- **Positive regression scenario:** moisture mean matches a manual strip average.
- **Negative regression scenario:** empty strips return 1.
