# Stage 6 — Ruleset gating

Question: confirm zone/cell overloads are unreachable under standard and that the limitation is stated in standard-facing docs, not only realism docs.

## What the source says

- There is no `standard` ruleset any more. `RulesetId` is exactly `'realism_v1'` (`src/farmbench/engine/state/advanced-systems-state.ts:17-18`), `resolveRunConfig` always returns `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts:241`), and `assertAdvancedSystemsState` rejects any other value (`src/farmbench/engine/state/invariants-advanced-systems.ts:413`). `'standard'` survives only as a difficulty tier (`DifficultyTier = 'standard' | 'hard' | 'stress'`), which changes capital, parcel quality and event frequency, not physics.
- The grid tick gate is `gridTickEnabled` (`grid-tick.ts:344-350`): true when any field carries both `gridRef` and `zones`. It does not consult `rulesetId`, `spatial.gridEnabled` or `spatial.zonesEnabled`. Opening fields always carry zones and a `gridRef` (`src/farmbench/engine/scenario.ts:724-725`), so the gate is true for every normal run.
- `SpatialConfig.zonesEnabled` and `gridEnabled` are validated (`invariants-advanced-systems.ts:408-409`) but read nowhere else; a caller passing `gridEnabled: false` still gets a live grid tick. That is an inert flag, not a ruleset gate.

## Documentation

- `lat.md/spatial-realism.md` says "There is no standard/realism toggle" and describes the gate as requiring a grid ref and zones.
- `lat.md/architecture.md#Rulesets and comparability` says every run shares one pinned realism system set and that there is no selection flag.
- Some comments are stale: `src/farmbench/engine/spatial/grid-tick.ts:17-18` still says the grid is gated on "the run ruleset is not `standard`", and `lat.md/spatial-internals.md`/`grid-tick` prose still mention `standard` runs. These do not match the type or the gate.

## Assessment

The gating is structural (single realism mode), not a runtime ruleset check. That is sound, but the stale `standard` comments and the inert `gridEnabled`/`zonesEnabled` flags are misleading. The limitation "no standard mode" is stated in the architecture/spatial docs, so the documentation half of the question passes; the flag half does not.

Runtime behavior: **not re-probed**.
