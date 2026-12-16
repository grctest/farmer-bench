# Rollup-cache-coherence farmer — agent-readiness audit

Lens: zone rollup means are invalidated on every dirty tick so cell changes reach field quality
and NAV. Persona: an AI agent warming a zone mean, forcing a cell change through a tick and
re-reading at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** Invalidation is version-scoped and fires whenever the raster changes, and keys include grid identity, so no stale mean can be returned after a dirty tick. But the cache is not on the settlement path at all: `cachedFieldRollup` has no live caller and settlement uses `qDayRollup` directly, so the memo is only an observability optimization.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Cache version/bumps visible in grid status. |
| 2 | Warm the cache | [02-warm-the-cache.md](02-warm-the-cache.md) | Miss then hit at the current version. |
| 3 | Dirty tick | [03-dirty-tick.md](03-dirty-tick.md) | Version bump clears entries on raster change. |
| 4 | Re-read | [04-re-read.md](04-re-read.md) | Recomputed, not stale. |
| 5 | Field quality | [05-field-quality.md](05-field-quality.md) | Field rollup is acres-weighted (test-only helper). |
| 6 | NAV | [06-nav.md](06-nav.md) | Zone qDay reaches NAV through scoring. |
| 7 | Live callers | [07-live-callers.md](07-live-callers.md) | Only the grid tool reads the cache. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Night deltas don't bump; memo not consulted by settlement. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
