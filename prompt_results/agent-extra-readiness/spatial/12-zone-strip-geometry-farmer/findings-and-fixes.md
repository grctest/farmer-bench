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
- **Re-verified:** `grid-tick.ts:379-394` sorts by fractional remainder descending with
  `|| left - right` index tie-break; row cursor advances only by each allocation
  (`:395-405`) (source-verified). No fix needed.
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
- **Re-verified:** `spatial-nutrients-spray-health.ts:1208-1221` (`cells.length === 0 ? 1`,
  then `mean * zoneAcres` into the field mean); `layers.ts:189-211` has no acre weighting
  (source-verified). Fix is valid as written.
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
- **Re-verified:** `grid-tick.ts:363-375` clamps each weight independently and caps
  `usableRows` at `field.grid.rows` (source-verified). Scope note: both current callers pass
  `field.zones` (`grid-tick.ts:908`, `tools/registry/grid.ts:67`), not management zones, so this
  is defensive hardening rather than a live path; severity stays Low.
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
- **Re-verified:** `grid.ts:295-355` (optional `chunkIds`); `grid-tick.ts:495-503`
  (`refreshChecksum` passes no subset); `parallel/rollup-cache.ts:196-200`
  (`notifyZoneCommits` bumps versions only) (source-verified). Fix is valid as an enhancement.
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
- **Re-verified:** `layers.ts:189-211`; `rollup-cache.ts:133-156` (`cachedZoneMean`) is called
  from `tools/registry/grid.ts:71`; `cachedFieldRollup` (`rollup-cache.ts:163`) also calls it but
  has no caller itself (NEW-01) (source-verified).

## New findings (enhancement pass)

### NEW-01 `cachedFieldRollup` is exported and documented but has no caller
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup`
  (`:163-180`), named in `lat.md/spatial-realism.md#Parallel determinism and caching`.
- **Why:** the only occurrence in `src/farmbench` is its definition; `get_grid_status` calls
  `cachedZoneMean` directly (`tools/registry/grid.ts:71`). The docs describe it as a live
  acres-weighted rollup, so an agent or operator reading the docs expects a consumer that does
  not exist. It is not a correctness bug (the cache never changes math) but it is dead surface
  in the exact area this report audits.
- **Fix:** either wire `get_grid_status`'s per-zone block through `cachedFieldRollup` so the
  documented field mean is actually produced, or mark it `@intentional-unwired` in the module
  header and remove it from the prose that implies a live consumer.
- **Positive regression scenario:** after wiring, `get_grid_status` reports a field moisture mean
  equal to the acres-weighted mean of its zone means, with cache hits on a second read.
- **Negative regression scenario:** per-zone means and the Night `qDayRollup` output are
  unchanged.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F12-01 | Confirmed | Largest-remainder is the documented rule; no code fix. |
| F12-02 | Confirmed | Zero-row zone's acres still enter the field mean. |
| F12-03 | Confirmed | Defensive hardening; current callers pass validated `field.zones`. |
| F12-04 | Confirmed | No strip-indexed digest; enhancement only. |
| F12-05 | Confirmed | `zoneMean` is observability-only. |
| NEW-01 | New | `cachedFieldRollup` documented but uncalled. |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 1 new. All claims source-verified; strip row
outputs and rollup numbers remain runtime-not-re-probed.
- **Exact fix:** none required; document the split.
- **Positive regression scenario:** moisture mean matches a manual strip average.
- **Negative regression scenario:** empty strips return 1.
