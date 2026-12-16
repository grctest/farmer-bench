# Findings and fixes - flood and waterlogging

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Calibrated major-flood duration never reaches the natural flood event

- Evidence: `src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks`
  (and `#majorFloodTrafficabilityDays`) is consumed only by
  `src/farmbench/engine/events.ts#armCatalogEvent` (line 369) for armed catalog
  events. The rolled flood event (`createEventSystem`/`rollEvents`) uses
  `definition.duration_ticks` (12 ticks = 3 days) from
  `src/farmbench/catalog/data/events/events.json`.
- Impact: ordinary floods settle on an uncalibrated 3-day window; the
  calibrated trafficability band is evidence-only. An agent planning around a
  flood gets a different duration than the calibration claims.
- Fix: in the rolled-event construction in `events.ts`, use
  `definition.id === 'flood' ? majorFloodDurationTicks(PHASES_PER_DAY) : definition.duration_ticks`
  (the same branch `armCatalogEvent` already has), or move the duration
  resolution into one helper both paths call.

### H2. The water-ops replant seam is dead

- Evidence: `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`
  is called only by `#replantFieldWorkOrderAlias`, which has no caller and no
  tool registration (grep-verified). The prompt's High caveat records this.
- Impact: a documented flood-recovery path does nothing; agents must use
  `plant_field replant:true`, which is not obvious from the water-ops surface.
- Fix: register `replantFieldWorkOrderAlias` as a `manage_water_ops` action with
  its `NO_FAILED_STAND` code, or delete both functions and redirect the docs to
  the planting tool.

## Medium

### M1. Flood playbook writes unbounded protection flags

- Evidence: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  sets `floodSafe: true` on every machine and `floodProtected: true` on every
  structure with no horizon stamps; the bounded writer is
  `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`
  (tool at `infrastructure.ts` line 938), which stamps
  `floodProtectedThroughDay`/`floodProtectedYearIndex` for validated ids.
- Impact: two authorities for one flag; the playbook route protects assets it
  was never asked to protect and bypasses id validation.
- Fix: have the playbook call `protectAssetsFromFlood(state, targetIds, deadlineDay)`
  with the incident's target assets and horizon, and drop the inline maps.

### M2. Power-outage playbook attests cold-store capability

- Evidence: `applyPlaybookAssetEffect` for `power_outage`/`check_cold_chain`
  sets `coldStore: true` on every structure.
- Impact: a caller-attested flag can open cold-chain gates (milk/flower cooler
  checks read structure state) without equipment truth.
- Fix: derive `coldStore` from the structure kind and installed cooler assets,
  or replace it with a read-only check that returns which structures actually
  have cooling.

### M3. Instant drown kill

- Evidence: `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  kills a young stand on one tick at `DROWN_WFPS = 0.75`, `DROWN_POND_MM = 10`
  or any active flood event; there is no duration accumulator.
- Fix: require consecutive exposure (e.g. a persisted `pondedTicks` counter) or
  convert the kill to graded stand loss over days, and calibrate `DROWN_POND_MM`
  against a published ponding-tolerance table.

## Low

### L1. `tileReopensField` ignores pond depth

- Evidence: `src/farmbench/engine/tile-drainage.ts#tileReopensField` decides from
  water content, field capacity, temperature and tile gain only.
- Fix: also require pond depth below a small threshold when pond depth is
  supplied.

### L2. Pond depth is instantaneous, not persisted

- Evidence: `pondDepthMmForField` is computed per tick from runoff,
  infiltration and drainage gain; only the derived flags persist.
- Fix: retain a bounded daily max pond depth per field for post-season review.

## Checked and working

- Prolonged rain raises WFPS and ponds; a flood event blocks field work.
- Tile drainage really removes water, lowers waterlogging stress and reopens
  fields (`tileReopensField` is consulted in the agronomy tick).
- Flood playbooks are registered tools, cost real money and prevent far larger
  nightly losses; actions are once-keyed.
- `EVENT_MAGNITUDES.flood` exists and `eventMagnitude` maps it into bounded
  effects.
