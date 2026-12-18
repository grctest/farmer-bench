# Field-delta-codec farmer — agent-readiness audit

**Lens:** the live `GridChunkDelta` (`grid-chunk-delta-v1`) replay codec is what
persistence uses — not the bench snapshot-delta (`grid-delta-v1`) wrapper. The audit
asks whether this one slice works end-to-end through the public tool surface and a
seeded season, not whether the farm is broadly profitable.

**Persona:** an AI agent running a fixed-seed (`--seed 1`) 365-day season, taking
mid-season snapshots, stopping, and replaying from the persisted record to compare
rasters and the final checksum. No live model provider was invoked.

**Verdict: PARTIALLY READY — 0 high, 3 medium, 4 low.**
The codec is live in the sense that persistence writes `grid-chunk-delta-v1` records
and the plain `replay` command applies them through `decodeFieldDelta`. But the
doc-named producer `encodeFieldDelta` has no live caller, session/`--resume` replay
never applies the deltas, and the deltas are redundant over a full base raster, so
the replay cannot prove the codec actually carries state.

## Scope and evidence

- Source-first: every claim below is derived from the current checkout. The prior
  report in this folder was treated as a historical lead only; see
  [findings-and-fixes.md#Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit).
- **source-verified** = read in this checkout; **committed-artifact** = committed
  test/doc/spec artifact; **runtime-probed** = none. Per operator instruction the
  fixed-seed dispatcher/smoke probe (`bun run farmbench smoke --seed 1`) and all
  test commands were **skipped**; runtime behavior was not re-probed, so findings
  rest on static file/symbol evidence and the committed test inventory.
- Out of scope (per prompt §5): home life, succession, archive bundles/migrations
  except where a grid delta directly changes them.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_grid_status` exposes snapshot id/layer/dirty chunks/delta checksum on demand; nothing surfaces it proactively in the briefing. |
| 2 | Dirty chunks | [02-dirty-chunks.md](02-dirty-chunks.md) | Live `DirtyChunks` bitset marks correct 2-D chunks; the published `computeDirtyChunks` diff helper has no live caller. |
| 3 | Field delta encode | [03-field-delta-encode.md](03-field-delta-encode.md) | Sorted dirty chunks + explicit `chunkLens` + deterministic payload; the doc-named `encodeFieldDelta` is uncalled in `src/`. |
| 4 | Field delta decode | [04-field-delta-decode.md](04-field-delta-decode.md) | `decodeFieldDelta` validates geometry and overlays onto a copy; header checks were hardened since the prior audit. |
| 5 | Persistence call | [05-persistence-call.md](05-persistence-call.md) | `persistGridSnapshots` writes `grid-chunk-delta-v1` from `encodeRecordFieldDelta`, hashed and bound to the newest state snapshot. |
| 6 | Bench codec check | [06-bench-codec-check.md](06-bench-codec-check.md) | `encodeDelta`/`decodeDelta` are the shared low-level codec; `computeDirtyChunks` and the bench script are bench/test-only. |
| 7 | Replay | [07-replay.md](07-replay.md) | Plain `replay` applies deltas; `createSession`/`--resume` restore base rasters only, and `resumedMatches` is tautological. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Committed tests cover the wrapper round-trip and an 8-phase resume; no full-year persisted-codec proof. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and
exact file/symbol fixes.
