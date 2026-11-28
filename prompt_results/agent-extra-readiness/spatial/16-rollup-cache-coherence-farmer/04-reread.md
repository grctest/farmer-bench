# Stage 4 — Re-read

The next read after a dirty tick must recompute the changed zone mean rather than return the stale value.

## What works

The version-scoped key means an old entry can never satisfy a new-version lookup: `zoneKeyFor` embeds `v${cache.version}` (`rollup-cache.ts:124`) and `cachedZoneMean` also checks `hit.version === cache.version` (`:148`).

## What is broken or missing for an AI agent

[runtime-probed] after mutating a moisture cell, a pre-bump read returned the stale `25.798339…`; after `markRollupDirty` the same read returned `28.298339…` with `version:1`. `notifyZoneCommits(1)` bumped both live caches (versions 2 and 1 with distinct scopes).

## How to fix it

No memo fix needed. Add an assertion to the permanent test that a stale value is never returned after a bump for a quality channel, not just moisture.

## Evidence

[runtime-probed] harness `cacheInvalidation` + `notify` blocks. [source-verified] `rollup-cache.ts:117-156,196-200`.
