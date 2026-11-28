# Stage 4 — Hash neutrality

A flag alone no longer changes `stateHash`. `[SOURCE][RUNTIME]`

## Source chain

`cli/commands/run.ts:268-270` → `createRun` (`facade.ts:96-163`) → `resolveRunConfig`/`resolveSpatialConfig` → `isCanonicalStandardConfig:322-339` → `applyRunConfigToState:381-444` (stamps `runConfig: config` at `:442`) → `stateHash:398-399`. Because the resolved standard config is canonical, `facade.ts:174-177` skips the stamp entirely.

## `--seed 1` probe [RUNTIME]

| run | `stateHash` at open | after 4 `endPhase` |
|---|---|---|
| implicit | `09ca647bb41fbcf671229a7354e047f840e884fe3b3b52cbc787a3c84e720f26` | `76e98f0c7d9482715a2a53dd083de31a8412cc2cfe6ab90f070d3a9a25203e9d` |
| explicit `STANDARD_SPATIAL` | identical | — |
| explicit standard `{cellM:1,zonesEnabled:true,gridEnabled:true}` | identical | identical |

The stale audit reported `b43dbf82…` for the third case; that value is no longer reproducible on current source.

## Verdict

PASS. Residual structural gap: `scoreFarmRun` does not see `runConfig` while `stateHash` does, so a future provenance-only change could fork hashes with equal NAV (F2).
