# Findings and fixes — zone strip geometry

Verdict **READY-WITH-GAPS**: the row-strip geometry is proportional, headland-safe and neutral
for empty zones, but it is not the geometry coverage uses.

## F1 [Medium] Grid zone strips (rows) disagree with coverage zone slices (columns)

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (:571-627) vs `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` (:985-1015), the latter used by `#rasterizeOrderCoverage` (:1018).
- **Why:** qDay/burn/moisture zone means and zone progress/commits are computed over different cells; headland location also differs (bottom rows vs right columns).
- **Fix:** one canonical zone layout for both, with a parity test.
- **Evidence:** source-verified.

## F2 [Low] Zone index cache key is incomplete

- **Where:** `grid-tick.ts:1296-1321` keys on `${id}:${acres}` only.
- **Why:** a grid-dimension/`cellM`/field-acre change with the same zone list serves stale cell indexes.
- **Fix:** include grid rows/cols/cellM and field acres in the key.
- **Evidence:** source-verified.

## F3 [Low] Remainder rule differs from the documented expectation

- **Where:** `zoneStripsForField` distributes the remainder by largest fraction (`:596-614`).
- **Why:** the audit lens expects the final zone to take the leftover; the code gives it to the largest fractional shares.
- **Fix:** document largest-remainder (it is fairer) or change the code.
- **Evidence:** source-verified.

## F4 [Low] Zero-row zones with positive acres inflate the field mean

- **Where:** `qDayRollup` weights by `zoneAcres` with an empty zone mean of 1 (`spatial-nutrients-spray-health.ts:1213-1225`); strips come from `zoneStripsForField`.
- **Why:** a zone that got no rows still contributes its acres at neutral quality.
- **Fix:** weight by covered area, or warn when rows are zero for positive acres.
- **Evidence:** source-verified.

## F5 [Low] Headland is not published

- **Where:** `liveGridSummary` (`tools/registry/grid.ts:75-100`) publishes strips but not the excluded rows.
- **Fix:** add headland rows/cells.
- **Evidence:** source-verified.

## Verified working

- **source-verified** strip rows are acreage-proportional with largest-remainder rounding and tile the usable area without overlap (`grid-tick.ts:571-627`).
- **source-verified** leftover rows are headland, outside every strip (`usableRows`).
- **source-verified** a zero-row zone is `[]` and neutral in `zoneMean`/`qDayRollup` (`layers.ts:249-270`; `spatial-nutrients-spray-health.ts:1213-1218`).
- **source-verified** strips index `row * cols + col` and are consumed by the live Night close (`grid-tick.ts:1298-1327,1421`; `agronomy.ts:2261`).
