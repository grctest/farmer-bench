# Stage 5 — Cache independence

`src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache:54-67` allocates an empty cache with a unique `world-N` scope; `#cachedZoneMean:133-156` keys entries by `${scope}|${fieldId}|${zoneId}|${layer}|v${version}` (`:117-125`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- Scopes: A `world-4`, B `world-5` (distinct).
- After `markRollupDirty(cA,'A-tick')`: A `{version:1, bumps:1, entries:1, lastBumpReason:'A-tick'}`, B `{version:0, bumps:0, entries:1, lastBumpReason:null}`.
- Cached zone mean in A stayed value-identical across the bump (memo-only); B computed its own entry and matched the same value for the same raster bytes.

## Pass item

`cachedFieldRollup:163-180` is unused (F4), but `cachedZoneMean` is live via `tools/registry/grid.ts:60`; there is no cross-world memo hit because the scope is in the key.

## Verdict

PASS — the suspected shared-cache leak is absent.
