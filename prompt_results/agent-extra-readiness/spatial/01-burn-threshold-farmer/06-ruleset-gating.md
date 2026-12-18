# Stage 6 — Ruleset gating

**Question:** confirm zone/cell overloads are gated on a field carrying both a grid ref and zones,
and that this requirement is stated in agent-facing docs, not only internals docs.

**Verdict:** gating is correct and, on seed 1, always satisfied. The requirement is documented in
`lat.md` but not in the tool descriptions the agent actually sees.

## What works

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (lines 606-610) returns true only when
  some field has both `gridRef !== undefined` and `zones !== undefined`. `applyGridTickToState`
  skips fields lacking either (line 1600).
- `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` keeps zones + grid at `cellM: 1`, and
  `scenario.ts#createScenario` (lines 729-750) attaches realistic two-strip zones + gridRef to every
  opening field. So under `--seed 1` the agent never hits a field where the cell path is missing.
- Zone ids are discoverable: `field-work.ts#ZONE_WORK_HINT` (lines 280-281) and the `zoneId`/`zones[]`
  schema (lines 240-278) tell the agent to get ids from `get_zone_detail`.
- `lat.md/spatial-realism.md:5` states the gate explicitly; `lat.md/spatial-internals.md:5` describes
  the live wiring; `lat.md/crops.md:21` and `lat.md/state-seams.md:13,33,35` state the same seam.
  Those are the design docs the prompt directed us to read.

## What is broken or missing

- The agent-facing `spray_field` and `fertilise_field` descriptions
  (`tools/registry/field-work.ts:374-376`, `593-595`) mention zone scoping and label gates but never
  mention that per-cell burn thresholds apply only when a field carries a grid ref + zones, nor that
  cellM/LOD can be downgraded. **Finding L3.**
- `get_grid_status` (`tools/registry/grid.ts#gridToolEntries`) exposes `cellM` and `lod.degraded`, so
  the information exists — it just is not linked from the action tools as an enabling condition.
- No `standard` ruleset branch is reachable through the default scenario, so the "gate returns false
  for standard" case is a comparability/hash contract rather than an agent-visible choice; the
  prior report's suggestion to drop it is not warranted.

## Fix

- Append to `ZONE_WORK_HINT` (field-work.ts): "Per-cell burn/spray thresholds apply to fields with a
  grid ref + zones (default on seed 1); check `get_grid_status` for `cellM`/LOD before comparing a
  partial high-rate pass." Add the same sentence to the `get_zone_detail` description.
