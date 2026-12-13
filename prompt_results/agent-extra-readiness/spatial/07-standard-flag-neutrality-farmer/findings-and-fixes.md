# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## Medium

### M1. `spatial.gridEnabled`/`zonesEnabled` are hashed but have no physics consumer

- **Where:** `SpatialConfig` (`src/farmbench/engine/state/advanced-systems-state.ts:26-30`); resolved at `run-config.ts:118-132`; stamped into state at `run-config.ts:472`; validated at `invariants-advanced-systems.ts:408-409`; `gridTickEnabled` ignores them (`grid-tick.ts:344-350`). Only a comment mentions `gridEnabled:false` (`work-orders.ts:1120`).
- **Effect:** a caller passing `gridEnabled:false` changes `stateHash` (config is canonical state) while the grid tick keeps running and NAV is unchanged. That is exactly "different hashes with identical NAV", and the flag's name promises an opt-out it does not deliver.
- **Fix:** either gate `gridTickEnabled`/zone creation on the flags (real opt-out with matching physics) or drop them from `SpatialConfig` and the stored config so they cannot drift the hash.

### M2. No public surface to pass spatial flags

- **Where:** no CLI flag or tool argument for `cellM`/`zonesEnabled`/`gridEnabled`; only `RunConfigSelection.spatial` in code (`run-config.ts:24`). `STANDARD_SPATIAL`/`REALISM_SPATIAL`/`parseRulesetId` do not exist.
- **Effect:** the agent persona cannot perform the "explicit standard flags" action at all.
- **Fix:** if the comparison is still wanted, add an explicit run option (and a second reference run) or document that spatial fidelity is fixed and remove the persona premise from the benchmark.

## Low

### L1. The session entry path changes the hash with no NAV change

- **Where:** `createSession` (`src/farmbench/runner/dispatcher.ts#createSession`) applies `enableMarketRhythm` to a copy of opening state; documented in `lat.md/design-decisions.md#Immutable state`.
- **Fix:** keep `marketRhythm` outside `FarmState` (as `entryPath` metadata already is) or make it a neutral, canonically omitted default.

### L2. Stale `standard`-ruleset prose in grid comments

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:17-18` says the gate checks "the run ruleset is not `standard`"; the code checks only `gridRef` + zones, and no `standard` ruleset exists.
- **Fix:** update the comment to describe the actual gate.

## Premise correction

The named `STANDARD_SPATIAL`, `REALISM_SPATIAL` and `parseRulesetId` symbols are absent; there is a single realism ruleset. The audit is against the surviving `SPATIAL_DEFAULTS`/`resolveSpatialConfig` surface.
