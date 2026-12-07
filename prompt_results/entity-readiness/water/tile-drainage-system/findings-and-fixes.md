# Findings and fixes - tile drainage system

Ranked Critical / High / Medium / Low. No Critical or High findings established from
source. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.

## TD-B - `get_drainage_status` publishes the wrong next tool

- **Severity:** Medium (material agent friction)
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/infrastructure.ts:958`
- **Why it matters:** on a healthy tiled field the status tool returns
  `enablingTool: 'manage_water'`, but outlet block/unblock lives in `manage_water_ops`
  (`src/farmbench/tools/registry/water-operations.ts:87`). `manage_water` is a livestock
  stock-water tool (`src/farmbench/tools/livestock/livestock.ts:142`), so following the
  pointer leads an agent to the wrong action and a likely rejection.
- **Exact fix:** change the healthy-path value at infrastructure.ts:958 to
  `'manage_water_ops'` (and keep `'install_tile'`/`'repair_tile'` for the other states).
- **Positive regression:** healthy tiled field -> `enablingTool === 'manage_water_ops'`
  and a `manage_water_ops` block call succeeds.
- **Negative regression:** blown-out field -> `enablingTool === 'repair_tile'`
  (unchanged).

## TD-C - Direct `repair_tile` does not stamp the inspection day

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/infrastructure.ts:1004-1007`;
  scheduled path `src/farmbench/engine/crop-interventions.ts:215-216`
- **Why it matters:** the scheduled repair path records `lastTileInspectionDay`/`Year`,
  but the direct tool calls `repairTileBlowout` and never records when the run was
  serviced, so blowout-age and inspection history diverge by path.
- **Exact fix:** in the direct `repair_tile` handler, set
  `lastTileInspectionDay: state.clock.day` and `lastTileInspectionYear: state.clock.yearIndex`
  on the repaired drainage record.
- **Positive regression:** direct repair -> inspection day equals the clock day.
- **Negative regression:** no-blowout field -> `NO_BLOWOUT`, no stamp.

## TD-A - `install_tile` silently ignores design arguments

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/field-work.ts:1398-1406`
- **Why it matters:** `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, conditions and
  fractions are collected into `ignoredArgs` and the default grid is always installed.
  The tool advertises no such schema, so a caller passing them gets a silent no-op
  instead of a rejection or a customised grid.
- **Exact fix:** either drop the `ignoredArgs` handling (unknown args already fail
  schema validation) or explicitly reject any of those keys with a typed code.
- **Positive regression:** install with no extra args -> default grid, 95,000 c/acre.
- **Negative regression:** install with `spacingM: 3` -> explicit rejection, no charge.

## TD-D - `drainageNightEffects.drainedMm` is advisory and not applied

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/tile-drainage.ts:726-731`, `:752-759`;
  consumer `src/farmbench/engine/automation.ts:305-328`
- **Why it matters:** the Night seam computes `drainedMm` from the same curve as the
  agronomy quarter-day flux, but the agronomy flux is the sole soil-water writer and
  Night must not re-apply it. This is correct by design, but a reader could assume Night
  applies drainage twice. It is documented only in a comment.
- **Exact fix:** rename the field to `advisoryDrainedMm` (or expose it only in an
  advisory sub-object) so the non-writing nature is structural.
- **Positive regression:** soil water after Night equals the agronomy flux result (no
  double drain).
- **Negative regression:** a test that mistakenly applies `drainedMm` at Night would
  drain twice and fail the invariant.

## Summary
- Critical: 0
- High: 0
- Medium: 1 (TD-B)
- Low: 3 (TD-C, TD-A, TD-D)
