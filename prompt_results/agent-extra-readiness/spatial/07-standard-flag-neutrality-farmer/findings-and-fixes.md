# Findings and fixes — standard flag neutrality

Verdict **READY-WITH-GAPS**: explicit defaults are hash-neutral, but two spatial flags are hashed
without effect and one selection is ignored.

## F1 [Medium] `zonesEnabled`/`gridEnabled` change the hash but gate no physics

- **Where:** persisted in `FarmState.runConfig.spatial` (`run-config.ts:82-86,112-124,232-240`; `invariants-advanced-systems.ts:388-410`); `spatial/grid-tick.ts#gridTickEnabled` (:545-549) never reads them, and grep of `src/` finds no other consumer.
- **Why:** an explicit `gridEnabled: false` (or `zonesEnabled: false`) changes `stateHash` while the grid/zone tick keeps running - equal physics, different hash, the opposite of flag neutrality and a comparability hazard.
- **Fix:** consume the flags in the grid/zone gates, or drop them from hashed state.
- **Evidence:** source-verified (grep of consumers).

## F2 [Medium] `livestockDetail` selection is accepted and ignored

- **Where:** `RunConfigSelection.livestockDetail` (`run-config.ts:22`) is never read by `resolveRunConfig`, which hardcodes `livestock: { detail: 'individual' }` (:235); `resolveLivestockDetail` (:128-140) is called only by `tests/unit/w1-run-config-detail.test.ts`.
- **Why:** an explicit flag does nothing and is not disclosed.
- **Fix:** consume it and refuse non-default values under realism, or remove it.
- **Evidence:** source-verified.

## F3 [Low] No explicit-default hash-neutrality test

- **Where:** no committed test compares `stateHash` for implicit vs explicit-default spatial config.
- **Fix:** add the facade-level two-run equality test at a fixed seed.
- **Evidence:** committed-artifact (test inventory).

## F4 [Low] Spatial overrides are not reachable from tools

- **Where:** `facade.ts:153,190-195` and runner options are the only entry; the CLI parser was removed and no tool arg exists.
- **Why:** an agent cannot exercise the override path, only embedders can.
- **Fix:** document it as an embedder option and add a `get_run_config` read tool.
- **Evidence:** source-verified + committed-artifact (`lat.md/design-decisions.md#Realism behind data presence`).

## Verified working

- **source-verified** `SPATIAL_DEFAULTS` is the constant consumed by `resolveSpatialConfig` (`run-config.ts:82-86,115-123`).
- **source-verified** `resolveRunConfig` always stamps `realism_v1` and the realism spatial/livestock fields (`run-config.ts:202-250`).
- **source-verified** `cellM` is consumed at run creation (`facade.ts:192-195`).
- **source-verified** no flag adds or drops a tick system; the canonical set is asserted every phase (`tick.ts:26-43,104-215`).
