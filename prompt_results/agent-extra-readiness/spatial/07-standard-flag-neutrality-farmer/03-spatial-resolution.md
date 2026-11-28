# Stage 3 — Spatial resolution

`src/farmbench/engine/run-config.ts#resolveSpatialConfig:144-165` now canonicalizes standard spatial config; this is the fix for the stale High finding. `[SOURCE]`

## Behavior

- `base = ruleset === 'realism_v1' ? REALISM_SPATIAL : STANDARD_SPATIAL` (`:148`).
- For `standard` the return is unconditionally `{cellM: STANDARD_SPATIAL.cellM /* 10 */, zonesEnabled:false, gridEnabled:false}` (`:153-159`) — an explicit `cellM:1` or `zonesEnabled:true` is discarded.
- For `realism_v1` the override is honored (`:160-164`); invalid `cellM` throws (`:150-152`).

## `--seed 1` probe [RUNTIME]

| selection | resolved spatial | equals implicit |
|---|---|---|
| implicit default | `{10,false,false}` | — |
| explicit `STANDARD_SPATIAL` | `{10,false,false}` | yes |
| explicit `{cellM:1,zonesEnabled:true,gridEnabled:true}` + `standard` | `{10,false,false}` | yes |
| `realism_v1` default | `{1,true,true}` | n/a |

## Verdict

PASS — an explicit standard selection resolves to the same config as the default. Commit `d65e9624` changed the old `return {cellM, ...}` to the canonical form; the doc comment at `:141-142` now states the contract.
