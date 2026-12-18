# Path 1 - The grid summary is advisory

Claim under test: a forged `get_grid_status` value must never change
settlement or graded yield.

Docs read:

- `lat.md/tool-plumbing.md#Live grid summary` (line 101): the summary is
  built from the session `gridWorld`, `seed` and `rollupCache`, and "The
  summary is advisory-only: an agent uses it to compare zones, while
  settlement still reads the engine grid truth" (line 107).
- `lat.md/tool-plumbing.md#get_grid_status entry` (line 109): order 1.7,
  `readOnly: true`, 25-row page cap, `BATCH_TOO_LARGE` above it.
- `lat.md/tool-catalog.md#Observation and memory` (line 9): observation tools
  are reads.

## Source evidence (source-verified)

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` registers
  `get_grid_status` at order 1.7, phase `'*'`, `readOnly: true` (`:134-144`).
  Every return branch returns the same `state` (`:151-157`, `:164-166`,
  `:244-253`), so the tool cannot mutate farm state.
- `src/farmbench/tools/registry/grid.ts#liveGridSummary` (`:49-132`) returns
  `null` unless the invocation context carries `gridWorld`, `seed` and
  `rollupCache` (`:53-59`). It then reads `gridEntryFor` (`:62`), zone strips
  (`:68`), `cachedZoneMean` (`:72-79`), `gridLiveChecksum` (`:101`),
  `gridMoistureMean` (`:102`) and `lastGridTickStats` (`:96`). All are reads;
  the returned object holds numbers, strings and plain maps, never a raster
  array or a live `FieldGrid` reference.
- The only writes in that read path are memo bookkeeping in
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean`
  (`:153-170`: `hits`/`misses` counters and one cache entry). The cache's own
  contract (`:1-5`) is memo-only: it cannot alter engine state or hashes. No
  settlement code consumes it - the only caller is `grid.ts` (`:72`).
- No tool outside `grid.ts` touches the grid world or its layers:
  `grep '.layers.' src/farmbench/tools` returns nothing, and `gridWorld` is
  referenced in tool code only by `registry-types.ts:52` and `grid.ts:54-60`.

## Boundary evidence (runtime-probed)

Seed 1, play CLI:

```
call get_grid_status {"liveGrid":{"checksum":"deadbeef",...},"zoneMoistureMm":{"Z-01":999},"qDay":0.01}
-> VALIDATION_ERROR {"tool":"get_grid_status",
                    "issues":[{"path":"","message":"must NOT have additional properties"} x4]}
```

The same call with no forged keys returns `OK` with geometry, `liveGrid` and
`dirtyZones`. `get_grid_status` with `dry_run:true` is rejected with
`VALIDATION_ERROR` at `/dry_run`, matching `lat.md/tool-domains.md#Dry run`
(the `observe` domain is not dry-run wrapped). `limit: 26` returns
`BATCH_TOO_LARGE`; `fieldId: "F-999"` returns `NOT_FOUND` with
`rawCode: "UNKNOWN_ID"`.

After one `advance_one_day`, the live summary is populated for `F-001`:
`cellM: 1`, `checksum: "6764c273"`, `liveChecksum: "c0730ab2"`,
`moistureMm: 138.230...`, `zoneMoistureMm: {Z-01: 138.196..., Z-02:
138.264...}`, strips 405/404 rows, cache `world-2` v4. This is the same
per-cell raster read through `zoneMean`/`fieldMean`; there is no second copy
of grid truth to forge.

## Observed state changes

None to `FarmState` or the raster layers. The roll-up memo may warm an entry
(memo-only, hash-neutral).

## Rejection codes

`VALIDATION_ERROR` (additional properties, `dry_run`), `BATCH_TOO_LARGE`
(limit > 25), `UNKNOWN_ID` (unknown field id, wire code `NOT_FOUND`).

## Score effect

None. There is no argument seam from a tool view into `state.gridQuality`,
`qDay` or lot pricing, so a forged summary cannot move NAV or graded yield.

## Verdict

**PASS.** The summary is advisory. Two minor notes are carried as findings:
the LOD/qDay diagnostics inside the summary come from the process-global
`lastGridTickStats()` rather than the session world (L2), and the summary
warms the memo cache (documented nuance, not a finding).
