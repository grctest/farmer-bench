# Findings and fixes — LOD coarsening and dirty-chunk deltas

Severity order: Medium → Low. The stale Low "coarsened replay not runtime-probed" is resolved at the end. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — Medium: `lodBriefingWarning` / `enforceLOD` are dead helpers; the notice bypasses them

**File/symbol:** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57-59` is called only by `#enforceLOD:75`; `enforceLOD:69-80` has no caller in `src/`, `scripts/`, or `tests/` except `tests/unit/parallel-rollup-cache.test.ts:118-133`. `[SOURCE][ARTIFACT]` The live path is `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:392-397` → `lodWarning: decision.warning` (`:428`) → `applyGridTickToState:836-848` pushing `GRID_LOD_DOWNGRADE` with `message: entry.lodWarning`; `restoreFieldGrid:1119-1121` reuses `lodWarned`. `lat.md/spatial-internals.md#Level of detail:35-37` names `lodBriefingWarning` as the surfacing helper.

**RUNTIME:** `enforceLOD` on a degraded decision returns `mustWarn:true` and a non-null warning identical to `decision.warning` — the helper works, nobody calls it. `probeCoarse.ts` forced a live downgrade and the source path emitted the notice through `entry.lodWarning`.

**Impact:** a doc-named publication helper is a no-caller seam; an auditor trusting the doc would count a warning the helper never emits. The agent-visible outcome still holds via `state.notices`.

**Fix:** call `enforceLOD` at `ensureFieldGrid:392` and use `{briefingWarning, mustWarn}` to build the notice, or delete both helpers and correct the doc. Keep `decideLOD`/`estimateGridMB` — they are live at `:392`, `:102`.

---

## F2 — Medium: `computeDirtyChunks` is bench-only, not the live dirty detector

**File/symbol:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` callers are `scripts/bench/parallel-bench.ts:198,201` and `tests/unit/parallel-determinism.test.ts:91` only. Live dirtiness uses `src/farmbench/engine/spatial/grid.ts#DirtyChunks`, marked at `grid-tick.ts:915-919`, read via `dirtyList()` at `:691`, `:1194`, and snapshotted at `:1075`. `encodeChunkSlices:1160-1183` needs `chunkLens` for short 2-D edge chunks, which fixed-slice `computeDirtyChunks` cannot supply. `[SOURCE][ARTIFACT]`

**RUNTIME:** `computeDirtyChunks(prev,curr,64)` → `[0,6]`; the persisted 18-layer commit reported dirty ids from `dirtyBits` via `encodeRecordFieldDelta`, not from this helper.

**Impact:** `lat.md/spatial-internals.md#Delta encoding:41-45` names `computeDirtyChunks` as the detector feeding the replay codec; on the live path that is false.

**Fix:** relabel it as a bench codec helper in the doc, or route it into `encodeChunkSlices` with explicit per-chunk lengths. Do not replace `DirtyChunks.dirtyList()` — 5/10 m edge chunks would break.

---

## F3 — Medium: no structured LOD/dirty/delta telemetry in agent observation

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` returns `{cellM, checksum, moistureMm, zoneMoistureMm}`; the `get_grid_status` payload (`:143-180`) has no `lodDegraded`, `ladder`, `dirtyCount`, `estMB`, or delta checksums. `src/farmbench/engine/observe.ts#buildObservation` has no LOD section (its only ruleset read is `strict` at `:371`). The data exists in `src/farmbench/engine/spatial/grid-tick.ts#GridFieldStats:149-162` (`lodDegraded`, `phase`, `dirtyBefore`, `dirtyClosed`, `cells`, `qDayByZone`, `checksum`) but reaches only `lastGridTickStats():236-238`. `[SOURCE]`

**RUNTIME:** `get_grid_status` on a seeded run returned `dataKeys: ['grids','total','nextCursor','snapshotId']` with no LOD/dirty fields.

**Impact:** the persona cannot verify "bounded, warned, replayable coarsening" from its briefing; `cellM:5` and its degraded warning are indistinguishable without reading raw notice text.

**Fix:** project `lastGridTickStats()` fields into `buildObservation` and `get_grid_status`, including per-layer delta checksums from `persistence/grid-snapshots.ts#gridSnapshotStatus:127-153`.

---

## F4 — Low: bench still hard-codes 12 layers; the live guard uses 27

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:120-121` = `LAYER_NAMES.length (18) + QUALITY_CHANNELS.length (6) + 3 = 27`, passed to `estimateGridMB` at `:394`. `scripts/bench/parallel-bench.ts:191,307-309,362-363,367` still uses literal `12`. `[SOURCE]`

**RUNTIME:** `estimateGridMB(1_000_000, 27) = 102.997 MB` vs `37.25 MB` at 12 layers. `lat.md/spatial-internals.md#Level of detail:37` states 27 explicit layers.

**Impact:** bench memory projections understate the live guard by >2.7×; LOD decisions at tight caps differ between the bench table and the engine.

**Fix:** import `GRID_ESTIMATE_LAYERS` from `grid-tick.ts` in the bench instead of hard-coding 12.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `lodBriefingWarning`/`enforceLOD` dead; notice uses `entry.lodWarning` directly |
| F2 | Medium | `computeDirtyChunks` bench-only; live path uses `DirtyChunks.dirtyList()` |
| F3 | Medium | No structured LOD/dirty/delta telemetry in observation tools |
| F4 | Low | Bench estimates 12 layers; live guard uses 27 |

## Resolved since the stale audit (do not re-report as open)

1. **RESOLVED (stale Low F5)** — forced coarsened persisted replay is now runtime-probed: `maxGridMB: 0.01` on a seed-1 realism field coarsened to `cellM:10` (1,620 cells) with warning "estimated 16.7MB exceeds maxGridMB 0.01MB; cellM 1m → 10m"; snapshot committed to `:memory:` SQLite with 18 deltas; `restoreGridSnapshotsForReplay` returned `recordChecksum === restoredChecksum === 95b3b00d` and preserved `moistureMm[0] = 77`. `[RUNTIME]`
2. **PASS (re-verified)** — `estimateGridMB`, `decideLOD` ladder, non-null warnings, and `enforceLOD`'s must-warn logic behave as documented (`probeA.ts`). `[RUNTIME]`
3. **PASS (re-verified)** — `bun test tests/unit/engine/grid-tick-wiring.test.ts` → 17 pass / 0 fail (8,246 expects). `[RUNTIME][ARTIFACT]`
4. **PASS (re-verified)** — `encodeDelta` sorts chunks, checksums bytes, and `decodeDelta` round-trips bit-identically with tamper rejection. `[RUNTIME]`

## Blocker

None. No source, test, config, doc, golden artifact, or folder outside this output folder was modified.
