# Findings and fixes

Ranked. No Critical or High findings: the rollup chain is live and acreage-weighted.

## ZR-01 (Low) — `qDayForCell` is a published helper with no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell`
  (`:1164`).
- Re-verified: `qDayForCell` has one match in `src/` (the definition, `:1164`) and none in
  `scripts/`; the live close is `kernels.ts#closeDayCell` (`:271`) from `grid-tick.ts:969` with
  `DEFAULT_SENSITIVITIES` (`kernels.ts:306-313`, weights 0.25/0.2/0.2/0.15/0.1/0.1, not equal
  sixths) (source-verified).
- Why: the design docs describe `qDayForCell` as the per-cell quality input to the rollup,
  but nothing in `src/farmbench` calls it. The live Night close uses
  `src/farmbench/engine/spatial/kernels.ts#closeDayCell` (`:271`) from
  `src/farmbench/engine/spatial/grid-tick.ts:969`. Worse, `qDayForCell` with no
  sensitivities uses equal `1/6` weights, while the live close uses `DEFAULT_SENSITIVITIES`,
  so the two would disagree if the dead one were revived.
- Fix: either delete `qDayForCell` and update `lat.md/spatial-internals.md:65`, or make
  `closeDayCell` delegate to it with `DEFAULT_SENSITIVITIES` so there is one authority.
- Regression scenario:
  - Positive: a uniform zone yields the same `qDay` from `closeDayCell` and the single
    authority.
  - Negative: a cell with one failed channel yields a lower `qDay` than the equal-weight
    blend, proving the sensitivity weights are applied.

## ZR-02 (Medium) — grid telemetry is process-global, not session-scoped

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats`
  (`:274-279`) consumed by `src/farmbench/tools/registry/grid.ts` (`:95`, `:117-119`).
- Re-verified: `lastStats` is a module-level `let` assigned at `grid-tick.ts:1273` and cleared
  at `:318`; `lastGridTickStats()` takes no world argument and is read at
  `tools/registry/grid.ts:95` (source-verified).
- Why: `lastStats` is one module-global array assigned at the end of every
  `applyGridTickToState`. Two sessions (worlds) ticking in one process overwrite each other,
  so `get_grid_status` can report another run's `fieldQDay`, `qDayByZone` and checksum even
  though the raster world is per-session.
- Fix: store the last stats on `GridWorld` (e.g. `world.lastStats`) and have
  `lastGridTickStats(world?)` read it; or have the grid tool read `state.gridQuality`
  directly for `qDayByZone` and only use stats for LOD/dirty-chunk counters.
- Regression scenario:
  - Positive: two sessions with different field quality each read their own values.
  - Negative: interleaving a tick in session A then reading session B returns B's values
    (currently returns A's).

## New findings (enhancement pass)

### NEW-01 (Low) - per-operation progress rollup is normalized over participating zones only

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/field-zones.ts#rollupZoneScalars` (`:276-286`),
  `#describeFieldZones` (`:530-567`).
- Why: for each operation the rollup sums `value * zone.acres` and divides by the acres of
  zones that actually carry a finite value. A zone that has not started the operation is
  excluded from the denominator, so a one-acre zone at 100% reports `progress[op] = 100` for a
  hundred-acre field where the other 99 acres have no entry. `get_zones` returns this as the
  field-level scalar alongside the per-zone values, so an agent that reads only the scalar is
  misled about completion.
- Fix: either include every zone's acres in the denominator (treating a missing entry as 0) or
  rename/label the value as "mean over participating zones" and expose the participating
  acres. Keep the per-zone map as the authoritative detail.
- Regression scenario:
  - Positive: one 1-acre zone at 100% and one 99-acre zone with no entry must report
    `progress[op] = 1` (or a labelled 100%-of-1-acre), not 100.
  - Negative: when every zone has an entry, the value must equal today's acreage-weighted mean.

## Enhancement pass summary

| Disposition | Findings |
| --- | --- |
| Confirmed | ZR-01, ZR-02 |
| Corrected | none |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01 |

Fix assessments: ZR-01 valid (the two implementations really do disagree - `DEFAULT_SENSITIVITIES` is not equal-weighted). ZR-02 valid; the alternative "read `state.gridQuality` directly" is the smaller fix and removes the global entirely. NEW-01 is a Low observability/weighting defect, not a settlement defect.
