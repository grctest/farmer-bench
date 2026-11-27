# Layer-inventory farmer — readiness audit index

Scope: one narrow systems lens — **is every declared raster layer and quality channel actually allocated, advanced, hashed, persisted and observable through the public tool surface across a fixed-seed 365-day season?** An agent adopts the persona of running a realism farm under `--seed 1`, seeds a field, mutates a non-moisture layer, reads `get_grid_status`, round-trips a grid snapshot, and drives a seeded year. The audit is not about broad profitability. A published helper with no caller, an advisory-only metric, or a metric that cannot change a decision is recorded as a finding.

Research-only: no source, test, or `lat.md/` file was modified; nothing was committed.

## Probe setup

All observed results were produced by actually running the repository through its public APIs and scripts with the workspace bun (`/workspace/.tools/bun`, v1.4.4) and the unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-14`. No live model provider was invoked. Concurrent external edits were observed in `src/farmbench/engine/agronomy.ts` (an `agronomy.ts.new` sibling existed during the run); every probe parsed and ran against the live tree, so no mirror was needed. Probe scripts were written only under `/tmp/opencode/probe-spatial-14/`; artifacts there are small JSON/text files.

| Probe | Command | Observed result |
|---|---|---|
| Environment | `bun --version` / `bun run farmbench smoke --seed 1` | bun 1.4.4; `smoke_completed`, `phasesAdvanced: 4`, `stateHash e4f7b0d0…`, notice "does not run farm mechanics" — **no grid or layer state** |
| Wiring suite | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass / 0 fail, 8246 `expect()` calls, 26.53s |
| Tick bench | `bun scripts/bench/tick-bench.ts --seed 1 --ticks 40` | standard p95 16.242ms; synthetic realism p95 0.868ms; synthetic `layers: 3` (bench harness, 2×162k cells) |
| Persona probe A | `bun /tmp/opencode/probe-spatial-14/probe.ts` (createRun → createSession → `end_phase` → `get_grid_status` → mutate layer → snapshot/restore) | 18 layers, 6 channels, `GRID_ESTIMATE_LAYERS=27`; alloc 161,800 cells/52 chunks at 1m; `liveGrid` keys only `[cellM, checksum, moistureMm, zoneMoistureMm]`; checksum `72709aeb → 420f74e0` after mutating `phosphorusKgHa[0]` and `qManagement[0]` while moisture stayed identical; snapshot round-trip identical; tampering a layer rejected |
| Persona probe B | `bun /tmp/opencode/probe-spatial-14/probe2.ts` (checksum-scope + planted 1460-tick year via `endPhase`) | tampering `runningDayQ.water`, `qDay`, `tickWeight`, `thermalUnweighted` all **not** rejected; 1460 ticks reached year 1/day 1; `qDay` mean exactly 1; `water/pest/physical/management` channels pinned at 1; `qWater…qManagement` buffers all 0; P/K/pH/OM constant, 6 layers all 0 |
| Persona probe C | `bun /tmp/opencode/probe-spatial-14/probe3.ts` (12-tick entry-identity parity at cellM 1 vs 10) | cellM 1: 1 distinct entry, `lastNightClosed` advances day 1/2/3, `qDay[0]=1`; cellM 10: 12 distinct entries in 12 ticks, estimate 1618 vs actual 1620 cells, `qDay[0]=0` after Night close |
| Observability shape | `bun /tmp/opencode/probe-spatial-14/probe4.ts` | `get_grid_status.grid` block correct (`widthCells 200`, `heightCells 809`, `chunkCells 64`); `liveGrid` shallow (checksum + moisture only) |

A first attempt to drive the full 1m grid for 1460 ticks exceeded a 300s wall clock and was abandoned (no output fabricated); the year-long evidence uses the documented coarsened cellM ladder, with a 12-tick 1m probe for Night-close parity.

## Stage documents

1. [Orientation](01-orientation.md) — does a `--seed 1` agent see the declared layer/channel inventory before acting?
2. [Allocation](02-allocation.md) — does every declared name get a typed buffer and accumulator set?
3. [Advancement](03-advancement.md) — do M/A/E/N ticks update every running-day channel and soil layer?
4. [Hashing](04-hashing.md) — does a non-moisture change move the checksum, and what does the checksum actually cover?
5. [Persistence](05-persistence.md) — does a snapshot write and restore every layer/channel byte-for-byte?
6. [LOD estimate](06-lod-estimate.md) — does the estimate layer count match the real allocation, and what is the documented divergence?
7. [Live caller](07-live-caller.md) — which declared helpers have production callers, and which layers are read or advanced?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed year leave every layer live and observable?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `ensureFieldGrid` re-seeds the grid every tick at coarsened cellM because its cell-count formula disagrees with `createGridRef`; accumulators/dirty bits reset and `q_day` collapses to 0.
2. **Critical** — the checksum hashes six permanently-zero `q*` buffers but excludes the live `runningDayQ`, `qDay`, and weight arrays; tampering live quality state passes restore.
3. **High** — `get_grid_status` publishes only checksum + moisture, so 17 layers and all six channels are invisible to a tool-calling agent.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per prompt §1). Primary anchors: `lat.md/spatial-realism.md#Grid truth` (lines 13–17), `lat.md/spatial-realism.md#Grid snapshots` (25–29), `lat.md/spatial-internals.md#Cell kernels` (7–11), `lat.md/spatial-internals.md#Cell addressing and hashing` (13–17), `lat.md/spatial-internals.md#Level of detail` (25–29), `lat.md/spatial-internals.md#Delta encoding` (31–35), `lat.md/spatial-internals.md#Coverage masks` (37–41), `lat.md/architecture.md#Rulesets and comparability`, `lat.md/simulation.md#Tick ordering`, `lat.md/tools.md#Observations`, `lat.md/persistence-formats.md#Grid snapshots`, `lat.md/testing.md#Determinism and parallelism`, `lat.md/design-decisions.md#Resource discipline`.
