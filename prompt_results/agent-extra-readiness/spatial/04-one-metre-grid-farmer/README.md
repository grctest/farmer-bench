# One-metre-grid farmer — readiness audit index

Scope: one narrow systems lens — **a 1 m grid allocates rasters, ticks 1460 times a year and degrades visibly past the mask cap**. Fixed-seed (`--seed 1`) persona via public tools, no live model provider. LOD coarsening policy, snapshot replay and herd sharding are out of scope except where the 1 m grid changes them.

## Evidence conventions

- **[source-verified]** = exact file/symbol plus live caller chain in the current tree.
- **[runtime-probed]** = command/probe actually run (`/tmp/opencode/fb020-probes/`, Bun 1.4.5). Pre-existing files in this folder were read as stale hypotheses; the prior "coverage returned null with no notice for 1 m" claim was re-tested against current source.

## Probes actually run

| Probe | Observed |
|---|---|
| `pure.ts` | 200×809 m field: 1 m → 200×809 = **161,800 cells / 52 chunks**; 10 m → 20×81 = 1,620 cells / 2 chunks; `CHUNK_CELLS = 64`; `cellRngIndex(cell 123, salts 0/10) = 15104 / 15114`; `TICKS_PER_CROP_YEAR = 1460`, 4 phases/day |
| `pure.ts` allocation | `allocFieldGrid('f1',20,20,1,...)` → 18 layers, each Float32Array length 400, `qDay` filled 1 |
| `state.ts` / `state2.ts` | `gridTickEnabled(standard)=false`, `gridTickEnabled(realism_v1)=true`, realism field `cellM: 1`; cropped 1 m Night tick closed **52/52** chunks and wrote `gridQuality` |
| `bun run farmbench run --seed 1` | 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` |
| `--ruleset realism_v1 --cellM 1` full year | terminated by SIGTERM after 300 s; no completed-season evidence claimed |

## Stage documents

1. [Orientation](01-orientation.md) — grid existence, cellM and ruleset gating in tool reads.
2. [Geometry](02-geometry.md) — `createGridRef`, `CHUNK_CELLS`, raster count.
3. [Allocation](03-allocation.md) — `allocFieldGrid` live callers and per-layer rasters.
4. [Deterministic addressing](04-deterministic-addressing.md) — `cellRngIndex` stability across uses.
5. [Tick cadence](05-tick-cadence.md) — `gridTickEnabled`, `GRID_TICKS_PER_YEAR`, tick wiring.
6. [Coverage cap](06-coverage-cap.md) — `WORK_ORDER_MASK_CELL_CAP` and the logged fallback.
7. [Visible degradation](07-visible-degradation.md) — LOD/cap notices in agent-visible state.
8. [Evidence and settlement](08-evidence-and-settlement.md) — seeded-year observability.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (High)** — a 1 m realism 365-day run did not finish within 300 s; the persona cannot complete the season at the fidelity under audit.
2. **F2 (Medium)** — `get_grid_status` publishes `cellM`/checksum/moisture but not `lodDegraded`, `qDay`, or the cap-fallback state; `GRID_LOD_DOWNGRADE` is a notice only, so degradation is not visible where an agent checks grid state.
3. **F3 (Medium)** — the cap fallback notice (`WORK_ORDER_MASK_FALLBACK`) carries no `enablingTool` and no structured `overage` fields, so an agent cannot tell how far past `WORK_ORDER_MASK_CELL_CAP = 100_000` it went or what to do instead.

## Documentation grounding

Read: all non-test `lat.md/*.md` files (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) and root `README.md`. Primary: `lat.md/spatial-realism.md#Grid truth`, `lat.md/scheduler.md#Coverage and zones`, `#Coverage encoding and zone commits`, `lat.md/simulation.md#Tick ordering`, `#Absolute day and horizons`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/spatial-internals.md#Level of detail`.
