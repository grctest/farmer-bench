# Stage 2 — Coverage truth

**Question:** does rasterizing a half-field pass mark only worked cells, and is that mask
carried into the application rather than discarded?

**Docs read:** `lat.md/spatial-internals.md#Coverage masks`, `lat.md/scheduler.md#Coverage and
zones` and `#Coverage encoding and zone commits`, `lat.md/engine-support.md#Zones and spatial
readers`.

## What works (source-verified)

- `src/farmbench/engine/spatial/coverage.ts#rasterizePasses` (`:31–65`) writes `1` only for
  cells inside each pass rectangle, marks their chunk dirty, and returns newly worked cells;
  `add=false` skips already-worked cells. `rasterizePolygon` (`:67–90`) does the same for an
  arbitrary `FieldPolygon` using an even-odd point-in-polygon test.
- `coverage.ts#workedFraction` (`:156–163`) is worked cells divided by *all* grid cells, and
  `coverageMetadata` (`:178–233`) adds geometry/headland cells only when geometry is supplied.
- The live work-order path uses it: `engine/scheduler/work-orders.ts#rasterizeOrderCoverage`
  (`:1018–1035`) calls `rasterizePasses`, and `advanceWorkOrder` (`:1224–1290`) rasterizes
  total zone progress on every advance, cross-checks `workedFraction(mask) * order.acres`
  against acres-exact `doneAcres` (`:1272–1281`), then encodes `doneRuns` from the mask
  (`:1282–1290`) with a logged fallback when over the run cap. `assertCoverageInvariants`
  enforces sorted, non-overlapping runs.
- `commitZone` is idempotent (`work-orders.ts#commitZone`, :1380–1389) and `newlyCompletedZones`
  (`:1363–1373`) drives one commit per zone, so a pause/resume cannot double-apply.

## What is broken or missing

- **The mask is discarded at the application boundary.** `engine/crop-zone-commit.ts#applyZoneDECommit`
  passes `targetZoneIds: [zoneId]` plus a scalar `workedFraction` to
  `applyFertilizerToZones` (`:1413–1423`), `applySprayToZones` (`:1445–1454`),
  `applyLimeToZones` (`:1376–1385`) and, via `applyPenManureZoneSpread`, `applyManureToZones`
  (`:195–198`, `:1322–1360`). None of the deposit helpers accepts a mask or cell indices;
  they apply the full rate to every cell in the target zone
  (`spatial-nutrients-spray-health.ts:556–566`, `:835–885`, `:1081–1096`). Per-cell
  selectivity exists only in the raster path (`grid-tick.ts#queueZoneCommitDeltas`,
  `:1570–1604`), not in the zone soil truth the agent is told to check.
- **`workedFraction` is not worked-area-derived on the live path.** The value passed to the
  appliers comes from `crop-zone-commit.ts#zoneWorkedFraction` (`:167–174`) =
  `order.zoneProgress[zoneId] / 100`. `applyZoneDECommit` fires only from
  `newlyCompletedZones`, and `isZoneComplete` is `zoneProgress >= 100`
  (`work-orders.ts#isZoneComplete`, :1352–1353), so at commit the value is **1**. The second
  call site (`scheduler/index.ts:2661–2668`) handles unzoned D/E orders on zoned fields where
  `zoneProgress` is absent, so the value is `undefined`. `coverage.ts#workedFraction` is used
  only for the mask/acres cross-check (`work-orders.ts:1272`) and for snapshot rollups
  (`spatial/io.ts:256–261`) — never as the rate denominator. This is the concrete form of the
  suspected "partial pass averaged/handled at whole-field rate" seam: the rate cap exists but
  its denominator is never a partial worked fraction in production.
- **Polygon coverage is unreachable by default.** `advanceWorkOrder` only rasterizes a
  polygon when `polygonCoverageMaskingEnabled` or an order-supplied `polygon` is present
  (`work-orders.ts:1236–1259`), and no live caller supplies either (grep finds the flags only
  at `work-orders.ts:433–434,1238–1242` and `run-config.ts`). There is no default field-boundary
  polygon producer.

## Fix

- Thread the raster mask (or per-zone worked-cell indices and a true
  `workedCells / zoneCells` fraction) from `advanceWorkOrder` into `applyZoneDECommit` and
  from there into the four deposit helpers; apply the rate only to worked cells, and derive
  `coverageCappedRate`'s denominator from worked area (coverage.ts#workedFraction) rather than
  `zoneProgress/100`.
- Wire `polygonCoverageMaskingEnabledFor`/`coverageGeometryFromFieldEnabledFor` from
  `engine/run-config.ts` into the live `advanceWorkOrder` options, and add a field-boundary
  polygon producer, or remove the polygon promise from `lat.md/spatial-internals.md#Coverage masks`.

**Evidence:** source-verified; no fixed-seed dispatcher probe run (see README).
