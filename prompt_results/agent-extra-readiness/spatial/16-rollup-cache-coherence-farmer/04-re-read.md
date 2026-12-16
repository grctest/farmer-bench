# Stage 4 — Re-read

Question: does the next read recompute the changed zone mean instead of returning the stale value?

## What works

- **source-verified** after a bump, `entries` is empty and the new key embeds the new `cache.version`, so `cachedZoneMean` necessarily misses and recomputes (`rollup-cache.ts:153-170`).
- **source-verified** even without a bump, the key carries the per-grid identity number (`gridIdentityFor(field)`, `:111-125`) and the strip signature (`zoneKeyFor`), so a changed grid object or strip layout cannot hit an old entry.
- **source-verified** a hit is only accepted when `hit.version === cache.version` (`:161-164`).

## Gaps

None found for reads after a bumped tick; the Night-delta case (stage 3) is the exception because no bump happens.

## Fix

None beyond stage 3.
