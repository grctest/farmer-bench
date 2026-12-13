# Verification

## Method

- Source-only audit of `lat.md` design docs (spatial-internals, spatial-realism, simulation, tool-domains, tool-catalog, engine-support, precision-agronomy, architecture, design-decisions) and the named source files.
- Caller tracing with workspace-wide grep over `src/`, `scripts/` and `tests/` (`*.ts`).
- No dispatcher probe, no `bun` run, no app start, no full test suite, no live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; only this target folder was written.

## Verified in source

- `burnFactorsForSoil` is shared by the scalar and grid paths, with identical constants.
- `qDayRollup` is called by the Night close and its output enters `gridQuality`, harvest yield and NAV.
- `applyFertilizerToZones`/`applySprayToZones` are reached from the scheduler's zone commit.
- `spatialNutrientSprayThresholdTable`, `qDayForCell`, `applyCropNutrientUptakeToCell` and `bufferMaskBlocked` have no live caller.

## Not verified (needs runtime)

- A fixed-seed (`--seed 1`) dispatcher probe of a half-field 2× pass showing burn in the worked strip.
- The final `stateHash`/NAV delta from a burn or spray-damage event.
- LOD downgrade notice appearance in the Morning briefing on an over-budget field.

These are marked **not re-probed** in every document that mentions them.
