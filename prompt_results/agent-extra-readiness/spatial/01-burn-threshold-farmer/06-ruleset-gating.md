# Stage 6 — Ruleset gating

Question: are zone/cell overloads unreachable under `standard`, and is that limitation stated in standard-facing docs?

## Source-verified gating

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:287-292` returns false when `state.runConfig?.rulesetId === 'standard'`, otherwise requires a field with both `gridRef` and `zones`.
- `src/farmbench/engine/scenario.ts#attachRealismZonesToField:275-296` attaches `zones`, `gridRef` and `zoneSoils`; `buildStartingState` does so only for `realism_v1` (`:300-303`, `:511`).
- `src/farmbench/engine/run-config.ts#parseSpatialCellM` admits 1/5/10 m; `STANDARD_SPATIAL` is `cellM: 10`, zones/grid off, `REALISM_SPATIAL` is `cellM: 1` with both on (`lat.md/architecture.md#Rulesets and comparability`).
- `applyGridTickToState:815` returns state by reference when disabled, keeping standard hashes unchanged (`lat.md/spatial-realism.md#Grid truth`).

## Runtime probe [runtime-probed]

`state.ts`: `gridTickEnabled(standard) = false`; `gridTickEnabled(realism_v1) = true`, with 1 field carrying both `gridRef` and `zones` and `cellM: 1`. `pure.ts` confirmed geometry 1 m → 161,800 cells / 52 chunks, 10 m → 1,620 cells / 2 chunks for a 200×809 m field.

## Documentation gap [source-verified]

`lat.md/spatial-realism.md#Grid truth` and `#Field zones` state the realism-only rule clearly. Standard-facing docs do not: `lat.md/tool-catalog.md#Field and animals` lists fertilize/spray/zone tools without a realism caveat; `lat.md/tool-domains.md#Work-order tools` likewise; `README.md#Development` omits `--ruleset/--cellM` flags (they appear only in `README.md#Rulesets`). A standard-mode agent can therefore be promised a per-cell guarantee the tools do not provide.

## Fix

Add "realism_v1 only" caveats to the descriptions of `fertilise_field`, `spray_field`, `get_grid_status`, `get_zone_detail` and the work-order coverage tools; add the realism flags to the CLI quick-start in `README.md#Development`; report `rulesetId` in `buildObservation`.
