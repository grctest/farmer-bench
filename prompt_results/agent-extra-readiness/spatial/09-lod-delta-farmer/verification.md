# Verification

Re-derived from the current tree on 2026-12-29 (fixed seed `1`) with Bun 1.5.0.

## Evidence classes

- `runtime-probed` — output of the six fixed-seed probes in `probes/`.
- `source-verified` — caller chain confirmed by reading current `src/` and `rg`.
- `year-scale-reference` — the committed 365-day artifact at `docs/reference/scripted-year-baseline.json`.

## Scope documents read

`README.md` plus non-test `lat.md` docs only: `spatial-internals.md` (§Level of detail, §Delta encoding, §Grid IO), `spatial-realism.md` (§Grid truth, §Grid snapshots), `simulation.md` (four-phase clock), `tool-domains.md`, `tool-catalog.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` was read.

## Live-caller chain (source-verified)

| Helper / symbol | Live caller chain | Verdict |
|---|---|---|
| `lod.ts#estimateGridMB` | `decideLOD` → `ensureFieldGrid` → `applyGridTickToState` (system tick); also `gridMemoryMBForEstimate` → `get_grid_status.liveGrid.lod.estMB` | live |
| `lod.ts#decideLOD` | `ensureFieldGrid` (via `enforceLOD` when strict) → `applyGridTickToState` → `agronomy` system tick | live |
| `lod.ts#enforceLOD` | `ensureFieldGrid` only when `strictLODEnforcementEnabled` is true (run config or per-call option) | live (opt-in) |
| `lod.ts#DEFAULT_MAX_GRID_MB` | `ensureFieldGrid`, `applyGridTickToState` default `maxGridMB` | live |
| `lod.ts#lodBriefingWarning` | **only** `enforceLOD`; no observation/briefing caller (`buildObservation` projects `state.notices`, not this helper) | advisory / doc-wrong |
| `snapshot-delta.ts#computeDirtyChunks` | **no caller in `src/`**; only `scripts/bench/parallel-bench.ts` and tests | dead on live path |
| `snapshot-delta.ts#encodeDelta` | `grid-tick.ts#encodeChunkSlices` → `encodeFieldDelta` / `encodeRecordFieldDelta` → persistence `persistGridSnapshots` | live (via grid-tick codec) |
| `snapshot-delta.ts#decodeDelta` | `grid-tick.ts#decodeFieldDelta` → `restoreGridSnapshotsForReplay` (replay CLI) and tests | live (via grid-tick codec) |
| `grid-tick.ts#encodeFieldDelta` / `#decodeFieldDelta` | `encodeRecordFieldDelta`/`decodeFieldDelta` used by `persistence/grid-snapshots.ts` (`persistGridSnapshots`, `restoreGridSnapshotsForReplay`) and `replay.ts` | live |
| `grid-tick.ts#GRID_LOD_NOTICE_CODE` | `applyGridTickToState` adds `NOTICE-GRID-LOD-<fieldId>` to `state.notices`; `buildObservation`/`observe-views.ts` merges notices; `season-recap.ts` reads it | live |
| `observe.ts#buildObservation` | runner prompt/tool context; `observe-views.ts#buildObservationTail` merges `state.notices` (passive slice ≤100) | live |
| `tools/registry/grid.ts#get_grid_status` | `gridToolEntries` → registry list → dispatcher `invokeTool`; exposes `liveGrid.lod.{degraded,warning,estMB,cellM}` | live |

## Tool / schema surface

- `listTools()` under seed 1 exposes only `get_grid_status` and `report_grid_outage` for the grid domain.
- No tool `inputSchema` (checked in probe 01) contains `maxGridMB` or a grid-sizing `cellM`.
- `get_grid_status` schema accepts `fieldId`/`field_id`, `cursor`/`offset`, `limit` only.
- `spatial.cellM` is a run-config field (`run-config.ts#resolveSpatialConfig`), not a tool argument.
- Fields created by `registry/leases.ts` and `registry/land-auctions.ts` (`fieldForParcel`) have no `gridRef` and no `zones`; `grid.ts#gridTickEnabled` requires both, so such fields are never gridded.

## Probes run (all `--seed 1`)

| Probe | What it shows | Output |
|---|---|---|
| `probe-01-orientation.seed1.ts` | default field 200×809 m = 161,800 cells = 17.9 MB (cap 256 MB); no `cellM`/LOD in observation; `get_grid_status` shows `gridRef.cellM=1`, `lod.degraded=false` | `probes/probe-01-orientation.seed1.out` |
| `probe-02-memory-lod.seed1.ts` | estimate formula/boundary (2,314,098 cells = 256.0 MB fits); ladder 1→5→10 only; warning non-null on degrade; `ensureFieldGrid` on 1600×1600 m (283.2 MB) returns 5 m + non-null warning | `probes/probe-02-memory-lod.seed1.out` |
| `probe-03-warning-reach.seed1.ts` | tick emits `GRID_LOD_DOWNGRADE`, observation carries it verbatim, dispatcher `get_grid_status` shows `degraded=true`; 121-notice state drops the notice from observation | `probes/probe-03-warning-reach.seed1.out` |
| `probe-04-dirty-delta.seed1.ts` | `computeDirtyChunks` sorted/complete; `encodeDelta` deterministic; `decodeDelta` bit-identical and rejects unsorted/tampered/missing-v2/bad length; live `encodeFieldDelta` round-trips the live layer | `probes/probe-04-dirty-delta.seed1.out` |
| `probe-05-delayed-replay.seed1.ts` | coarsened 5 m field (102,400 cells, 25 chunks): delayed dirty-chunk delta (409,600 payload bytes) replays bit-identically into the pre-delay base, base untouched | `probes/probe-05-delayed-replay.seed1.out` |
| `probe-06-year-evidence.seed1.ts` | committed reference seed 1 (365 days): positional attempt with no LOD/cell fields, 0 harvested lots, unprofitable; live 3-phase run has no crop stand so `gridQuality` empty | `probes/probe-06-year-evidence.seed1.out` |

## Limitation: no full 365-day live dispatcher year

Full 365-day live dispatcher years are impractical in this environment (roughly 10 s per simulated day, >1 hour per season). Year-scale behaviour was therefore assessed from:
- the committed `docs/reference/scripted-year-baseline.json` seed-1 attempt (365 days, `outcome: completed`, `finalHash: 362bcd64…`, 0 harvested crop lots), which carries no LOD/coarsening telemetry;
- source verification of the tick wiring and the four-phase clock;
- the short fixed-seed runtime probes above.

No `runtime-probed` claim in this report covers day 365 of a live dispatcher season.

## lat.md references checked

- `lat.md/spatial-internals.md#Level of detail` — resolved; symbols match except `lodBriefingWarning` caller claim (see findings F-05).
- `lat.md/spatial-internals.md#Delta encoding` — resolved.
- `lat.md/spatial-realism.md#Grid truth` — resolved.
- `lat.md/simulation.md#Phase clock` — resolved.
- `lat.md/tool-domains.md` — resolved (grid tool surface).
