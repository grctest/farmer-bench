# Stage 6 — Ruleset gating

## Question

Confirm zone/cell overloads are unreachable under `standard`, and whether that limitation is stated in standard-facing docs rather than only the realism docs.

## Intended contract (docs)

`README.md#Rulesets` (lines 11–14): `standard` is the default whole-field behavior; `realism_v1` is opt-in with zones and a 1 m grid. `lat.md/architecture.md#Rulesets and comparability` (lines 21–25) and `lat.md/design-decisions.md#Realism behind data presence` (lines 31–35) say `parseRulesetId`/`STANDARD_SPATIAL` disable zones and grids and keep standard hashes legacy-identical. `lat.md/spatial-realism.md` (line 5) says zones/grids exist only behind data presence and the realism ruleset.

## What works

- Gating is real: `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217-223` returns `false` for `rulesetId === 'standard'` and otherwise requires `field.gridRef` and `field.zones`. `src/farmbench/engine/run-config.ts#STANDARD_SPATIAL` disables zones/grids at config parse; `src/farmbench/engine/systems.ts:78` skips realism systems for non-realism rulesets.
- `--seed 1` orientation probe: standard run has `fieldGrid: null`, `zones: 0`, and `get_grid_status` has `mentionsCellM: false`; realism run has `cellM: 1`, `zones: 1`. Both 365-day CLI runs complete 1460 steps (standard hash `8a648f99…`, realism hash `f4f66a3b…`) — standard is not disturbed by the realism code.

## What is broken or missing for an AI agent

- The limitation is stated at the **ruleset** level but not at the **tool** level. `lat.md/tool-catalog.md#Field and animals` (lines 13–17) and `lat.md/tool-domains.md#Work-order tools` (lines 25–29) list fertilize/spray/work-order tools without any note that per-cell burn thresholds and zone overloads require `--ruleset realism_v1`. An agent reading the standard-facing tool catalog will assume `fertilise_field` is subject to the advertised per-cell burn guarantee; it is not (stage 3).
- `lat.md/spatial-internals.md#Coverage masks` (line 41) and `#Cell nutrient and spray health` (lines 43–46) present `workedFraction` and burn thresholds as general internals; the realism-only scope appears only in `spatial-realism.md` and the source module header, not next to the tool descriptions an agent follows.
- `README.md#Development` (lines 37–46) documents `farmbench run` but never shows `--ruleset realism_v1 --cellM 10`, so the only way to reach the mechanic is undiscoverable from the quick-start surface.

## Fix

1. Add a one-line "realism_v1 only" caveat to the fertilize/spray/work-order entries in `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` and to the tool descriptions in `src/farmbench/tools/registry/field-work.ts#fertilise_field:411` / `#spray_field:179`.
2. Add `--ruleset realism_v1 --cellM 10` to the `README.md#Development` command list and to `lat.md/cli-and-operations.md#Command surface`.
3. Make `buildObservation` report `rulesetId` and whether per-cell burn is active so the agent can tell before acting.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217-223`; `src/farmbench/engine/systems.ts:70-78`; `--seed 1` probes `probe-orientation.json` (`standard.fieldGrid: null`, `realism_v1.fieldGrid.cellM: 1`), `smoke-seed1.txt`, `run-standard-seed1.txt`, `run-realism-seed1.txt`; docs `README.md#Rulesets:11-14`, `lat.md/architecture.md#Rulesets and comparability:21-25`, `lat.md/design-decisions.md#Realism behind data presence:31-35`.
