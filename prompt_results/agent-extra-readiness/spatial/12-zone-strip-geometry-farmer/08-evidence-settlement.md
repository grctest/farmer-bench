# Stage 8 — Evidence and settlement

**Question (prompt §3.8).** Does a fixed-seed 365-day year produce observable evidence that geometry
is correct, or is it only asserted in tests?

## What works (source-verified)

- Night close writes an observable quality record every cropped day:
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` sets
  `state.gridQuality.fields[fieldId] = { qDay, qDayByZone, yearIndex, day, checksum, burn? }`
  (:1733–1740, returned at :1861–1863). `gridQualityFactorFor` (:274–287) feeds this into harvest
  quality (`crop-completion.ts` :1429, `crop-completion-harvest.ts` :658) and field observation
  (`observe-views.ts` :3003), so it is settlement-bearing, not test-only.
- `get_grid_status` publishes a per-field evidence bundle: `liveGrid.checksum`, `liveChecksum`,
  `moistureMm`, `zoneMoistureMm`, `lod.qDayByZone`, `lod.fieldQDay`, `lod.tickChecksum`, cache
  version/bumps, `strips.zones[zoneId]` with row ranges and `coveredCells`, and `strips.headlandRows`
  (`src/farmbench/tools/registry/grid.ts#liveGridSummary` :98–131). The tool also overlays persisted
  snapshot layers/dirty chunks when a run store is attached (:167–186, :231–240).
- `gridLiveChecksum` hashes live bytes (`grid-tick.ts#gridLiveChecksum` :295–319), so a dropped zone
  write is visible across sessions; `hashCells` is the shared digest (`grid.ts#hashCells` :283–343).
- `buildOpeningStripZonesForField` (`scenario.ts#buildOpeningStripZonesForField` :322–375) calls
  `assertFieldZones` (:368) and the whole-field tool guard (:369–373), so the run opening itself is
  a live invariant check, not just a test fixture.

## What is broken / missing for the agent

- The observable evidence proves the *row-strip* rollup, but not that coverage used the same cells.
  With work coverage on columns (`work-orders.ts#coverageColumnSlices`), a seeded run can show
  clean `qDayByZone` and strip row ranges while the actual worked cells belong to different zone
  slices. The geometry is therefore only partly self-verifying (F1).
- The strip row ranges are not in `get_grid_status` until a tick has allocated the grid entry
  (`liveGridSummary` :62–63 returns `null`), so the opening phase produces no geometry evidence
  (F2 in stage 1).
- `farmbench smoke --seed 1` is **not** a geometry probe: per
  `lat.md/cli-commands.md#Catalog and smoke` (:9–17) it only advances the phase clock and never
  constructs a farm state or score. No strip evidence is emitted by that command.
- The prompt's named probes `tests/unit/engine/crop-zones.test.ts` and
  `tests/unit/engine/grid-tick-wiring.test.ts` were **not executed** (operator forbids tests); the
  wiring test asserts zone strips split a 2-zone field into acres-proportional bands
  (`lat.md/tests/unit-engine.md` :1151), which matches the source, but that assertion was not
  re-probed here.

## How to fix

Add a fixed-seed evidence probe that reads `get_grid_status` after `define_management_zones(70/30)`
and one completed work order, asserting that per-zone `coveredCells`, `qDayByZone` and dirty chunks
all reference the same cell set; wire this as a CLI/script probe (not a `bun test` harness) so an
operator can reproduce it without running the unit suite.

**Docs:** `lat.md/operator-dashboard.md#Grid drawer` (:906, web-client doc),
`lat.md/validity-evidence.md`, `lat.md/cli-commands.md#Catalog and smoke`.
**Runtime:** not re-probed.
