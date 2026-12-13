# Stage 4 — Re-read

Question: does the next read recompute the changed zone mean instead of returning the stale value?

## What the source shows

- A read after a bump cannot hit: `markRollupDirty` clears `entries`, and `cachedZoneMean` also checks `hit.version === cache.version` before returning (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:174-182`). A stale entry is therefore rejected twice over.
- On a miss the mean is recomputed from the live raster by `zoneMean` (`rollup-cache.ts:180`; `src/farmbench/engine/spatial/layers.ts:189-211`), so the fresh value reflects any changed cells.
- The one reader is `get_grid_status` (`src/farmbench/tools/registry/grid.ts:71-90`).

## Caveats

- For the moisture layer, dirty M/A/E ticks bump the version, so re-reads are coherent.
- If a future reader asks for `qDay` or another Night-written layer, the missing Night bump from `03-dirty-tick.md` would serve a stale mean until the next dirty M/A/E tick.
- A session rollback clears entries without bumping the version (`src/farmbench/runner/session-snapshot.ts:147`), which is safe because the entries are gone.

## Verdict

**PASS for the current moisture reader; latent stale-read for Night-written layers.**
