# Stage 7 — Damage settlement

**Question:** does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the
same seeded run?

**Verdict:** partial. Burn lowers closed `qDay`/`qDayByZone` and the **growing-book** NAV, but the
realized **zoned harvest** settlement — the path realism fields actually use — applies no grid
quality factor, so harvested lot yield/grade/NAV carries no burn debit.

## What works

- `spatial/grid-tick.ts#closeNightChunks` (lines 1326-1509) closes per-cell `qDay` via
  `kernels.ts#closeDayCell` and rolls it up with `qDayRollup` (line 1482) into `qDayByZone` and
  `fieldQDay`. Burn enters through `nutrientCellTick`'s `nutrientQuality` (line 1083), and spray
  damage through `sprayDepositCell` → `damage01` → `physicalQuality` (lines 1144-1158).
- `grid-tick.ts#applyGridTickToState` writes the closed quality to
  `state.gridQuality.fields[fieldId]` (lines 1734-1752), the canonical scoring seam.
- **Growing-book NAV is debited:** `engine/realism/zone-nav.ts#zoneCropValues` (lines 34-64) reads
  `quality.qDayByZone[zone.id]` and multiplies each zone stand's growing/perennial value by it.
- **Whole-field harvest paths are debited:** `crop-completion-harvest.ts:658` and
  `crop-completion.ts:1429` call `gridQualityFactorFor(state, field.id)` and scale
  `cumulativeQuality` and `biologicalYieldPerAcre`.
- Daily nutrient uptake debits the raster pools so the burn cause persists in state
  (`grid-tick.ts:1107-1118`).

## What is broken or missing

- **Zoned harvest ignores the closed per-cell quality.** `crop-zone-commit.ts#settleZonedHarvest`
  (lines 307+) never calls `gridQualityFactorFor`; the harvest case of `#applyZoneDECommit`
  (lines 1061-1076) passes no grid factor to `harvestZone`. Grep confirms `gridQualityFactorFor` has
  no caller in `crop-zone-commit.ts`.
- The zone stand's quality is not degraded during the season either:
  `agronomy.ts#createAgronomySystem` calls `crop-zones.ts#advanceAllZones` (line 2124) without a
  `quality` input, so `crop-zones.ts#advanceZoneTick` defaults `nutrientQuality: 1` (line 802).
  The scalar burn in `crop-nutrients.ts` is applied to the whole-field stand path (line 1433), not
  the zone stand path. Net effect: a burned zone's realized lot yield/grade is untouched even though
  its standing-crop valuation is discounted. **Finding H1.**
- Spray damage similarly flows only to `physicalQuality` in the grid close; on the zoned harvest
  path that has no settlement effect (same missing hook).

## Fix

- In `crop-zone-commit.ts#settleZonedHarvest`, compute
  `const gridFactor = gridQualityFactorFor(state, field.id, zone.id)` and scale the stand used for
  `harvestQualityOverlay`/`harvestZone` (`cumulativeQuality` and `biologicalYieldPerAcre`) exactly as
  `crop-completion-harvest.ts:658-674` does. Alternatively pass each zone's closed `nutrientQuality`
  into `advanceAllZones`'s `quality` input so the zone stand accumulates the burn during the season.
- Add a fixed-seed regression asserting that a burned zone's harvested lot bushels/value are lower
  than an unburned control at the same total rate (currently only the half-field raster/burn receipt
  is pinned).
