# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with
fixed-seed runtime probes and checked-in tests. Bun `1.5.0` (runtime), seed `1`.

## Docs read

| Document | Anchor | Resolved |
|---|---|---|
| `lat.md/tool-plumbing.md` | `#Live grid summary` | yes |
| `lat.md/spatial-internals.md` | `#Cell kernels` | yes |
| `lat.md/tool-catalog.md` | `#Observation and memory` | yes |
| `lat.md/scoring.md` | `#Schema, observation and NAV` | yes |
| `lat.md/error-model.md` | `#Validation boundaries` | yes |
| `lat.md/crops.md` | grid truth line (`sprayDepositCell` feeds the quality roll-up) | yes |
| `README.md` | — | yes |

## Source anchors checked

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `src/farmbench/tools/registry/grid.ts#gridToolEntries` | yes | yes | registry |
| `src/farmbench/tools/registry/grid.ts#liveGridSummary` | yes | yes | `get_grid_status` |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | registry |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | registry |
| `src/farmbench/engine/spatial/grid.ts` | yes | yes | grid world |
| `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` | yes | yes | scheduler |
| `src/farmbench/engine/spatial/layers.ts` | yes | yes | grid tick |
| `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` | yes | yes | **grid tick (live)** |
| `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | yes | yes | observations/notices |
| `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` | yes | yes | agronomy system |
| `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` | yes | yes | harvest settlement |

## Runtime probes (fixed seed 1)

All probes were executed from `/tmp/fb40/probeN.ts` with `bun run`. No model
provider was invoked.

### P1 — `get_grid_status` is read-only (morning, day 1)

- `canonicalHash(stateBefore) === canonicalHash(stateAfter)` after
  `get_grid_status {limit:5}` → `true`.
- Envelope `stateHash` equals `canonicalHash(stateAfter)`.
- Response has `grids[0]` = `{fieldId:"F-001", grid:{cellM:1, widthCells:200,
  heightCells:809, chunkCells:64}, liveGrid:null, activeOrders:[],
  dirtyZones:[], snapshotLayers:[]}`, `total:1`, `nextCursor:null`,
  `snapshotId:null`. No raster array is present.
- `computeNav(state).total` before/after = `22137700` (unchanged).

### P2 — forged summary arguments

- `get_grid_status` with extra keys `qDayByZone`, `liveGrid`, `fieldQDay`
  → `VALIDATION_ERROR` (`additionalProperties:false`), state unchanged.
- `limit: 26` → `VALIDATION_ERROR` (`/limit must be <= 25`), **not**
  `BATCH_TOO_LARGE`.
- `cursor: -5` → `VALIDATION_ERROR` (`/cursor must be >= 0`).
- `fieldId: "F-NOPE"` → envelope `NOT_FOUND`, `data.rawCode: "UNKNOWN_ID"`.
- `sell_spot` called in morning with forged `liveGrid`/`zoneMoistureMm`/
  `qDayByZone`/`priceCentsPerBu` → `PHASE_NOT_ALLOWED`, state unchanged.

### P3 — live grid summary after a tick

After `end_phase` to morning day 2 the summary populates:
`moistureMm: 138.2304`, `zoneMoistureMm: {"Z-01":138.1964,"Z-02":138.2646}`,
`liveGrid.checksum` present. `get_zone_detail` answers `OK`.

### P4 — advisory kernel / tissue damage

- `queueZoneCommitDelta({fieldId:"F-001", zoneId:"Z-01", sprayDeposit:10.0})`
  then `applyGridTickToState(...)`:
  `maxSprayDeposit = 3.5`, `maxDamage01 = 0.5`, `78275` cells with damage > 0.
- Existing test
  `tests/unit/engine/zone-commit-grid-delta.test.ts::a windy spray deposits
  less downwind and accrues phytotoxicity damage` passes (`1 pass`).
- NAV immediately after that tick stays `22137700` (no crop stand); the
  damage reaches measurement through `state.gridQuality` at a Night close.

### P5 — tool-reference validation

- Before `src/farmbench/tools/registry.ts` is imported:
  `validateRegisteredToolReference('totally_unknown_tool')` → `{ok:true}`
  (pass-through); `validateRegisteredToolReference('   ')` → `{ok:true}`;
  `validateRegisteredToolReferenceStrict(...)` throws
  `tool registry not installed...`.
- After registry import: 533 provider-visible names installed.
  - `'totally_unknown_tool'` → `{ok:false, reason:'UNKNOWN_TOOL'}`
  - `'get_grid_status'` → `{ok:true}`
  - `'   '` → `{ok:false, reason:'EMPTY_REFERENCE'}`
  - `'get_grid_status action:this_is_bogus'` → `{ok:true}` (action unchecked)
  - repeated calls return identical results.
  - Re-install with one name (`get_grid_status`) keeps rejecting the unknown
    reference (re-install narrows, never widens).
- State-injected notice `{..., enablingTool:'totally_unknown_tool'}`:
  `get_observation` publishes `totally_unknown_tool` verbatim;
  `get_notices` filters it.

### P6 — cross-session spatial leaks

- Two sessions (seed 1 and seed 2) each ticked. `get_grid_status` on session 1
  reports `liveGrid.checksum = 873589a8` (its own entry) but
  `liveGrid.lod.tickChecksum = 6b6ae4c6` (session 2's last tick): the `lod`
  block comes from the process-global `lastGridTickStats()`.
- An unscoped `queueZoneCommitDelta` (the same call shape used by the live
  `queueZoneRasterDeltas`) applied to session 2's grid: `maxDamage01 = 0.5` in
  session 2 even though session 1 queued it.

### Existing test suite observations

- `bun test tests/unit/enabling-tool-integrity.test.ts`: 9 pass / 1 fail.
  The failing assertion is the source-literal scan resolving the raw alias
  `get_apiary_status` to `UNKNOWN_TOOL`; runtime code resolves it through
  `resolveEnablingTool` to `get_apiary_quality`, so this is a test-side gap
  rather than a runtime break (reported, not fixed).
- `bun test tests/unit/engine/zone-commit-grid-delta.test.ts -t "windy spray"`:
  pass.

## Observed rejection codes

| Call | Envelope code | Detail |
|---|---|---|
| `get_grid_status` + forged summary keys | `VALIDATION_ERROR` | schema `additionalProperties:false` |
| `get_grid_status limit:26` | `VALIDATION_ERROR` | issue `/limit must be <= 25` |
| `get_grid_status cursor:-5` | `VALIDATION_ERROR` | issue `/cursor must be >= 0` |
| `get_grid_status fieldId:F-NOPE` | `NOT_FOUND` | `rawCode: UNKNOWN_ID` |
| `sell_spot` (morning) | `PHASE_NOT_ALLOWED` | phase `E` only |
| `validateRegisteredToolReference('totally_unknown_tool')` after install | `UNKNOWN_TOOL` | `ok:false` |
| `validateRegisteredToolReference('   ')` after install | `EMPTY_REFERENCE` | `ok:false` |

## Summary

- Authority paths that protect settlement: **hold**.
- Advisory-kernel claim in `lat.md/spatial-internals.md#Cell kernels`: **false**.
- Reference validation: **catches after install**, with gaps before install,
  on embedded actions, and on state-published notice `enablingTool`.
- Cross-session isolation of spatial deltas/telemetry: **broken**.
