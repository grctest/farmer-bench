# Prompt: The LOD-delta farmer

Audit of `prompts/extra-prompts/spatial/09-lod-delta-farmer.md` through one narrow lens: **LOD coarsening is bounded, warned, and keeps dirty-chunk delays replayable**. Re-derived from the current tree on 2026-12-29, fixed seed `1`.

## Post-fix verdict (2026-12-31)

**Ready for the LOD-delta lens — all ten audit findings (F-01 … F-10) are implemented and verified.**

- `configure_field_grid` exposes bounded grid sizing (`cellM` 1/5/10 and per-field `maxGridMB`) through the public dispatcher, and the seed-1 field can be coarsened on the next tick with a non-null `GRID_LOD_DOWNGRADE` warning; `get_grid_status` also publishes a read-only LOD preview before the first tick.
- Acquired fields (lease/buy/auction) now carry the two-strip zone layout and gridRef, so they enter the grid tick instead of being skipped.
- `GRID_LOD_DOWNGRADE` survives the 100-notice cap; the morning observation exposes `grid.cellM`, `grid.lodDegraded`, `grid.lodWarning` and `grid.maxGridMB`; `lodBriefingWarning` is the single notice-text authority; `enforceLOD.mustWarn` is true whenever a warning exists.
- `get_grid_delta` exposes the deterministic dirty-chunk delta read-only; `GridDelta`/`GridChunkDelta` carry `cellM` bound into `checksumV2` and reject a wrong-fidelity replay; `get_grid_status` has a pre-tick LOD preview.
- Year-scale telemetry records `lodDegraded`/`lodWarning` per field in the reference-year attempt; the committed artifact was not regenerated (policy), see the artifact note in `findings-and-fixes.md`.
- `computeDirtyChunks` is documented as the exact-diff reference helper while the live dirty source is the conservative `DirtyChunks` bitset.

## Original audit verdict (2026-12-29)

**Partially ready — the LOD and delta primitives are correct, bounded and deterministic when driven, and a downgrade warning does reach observation, but the coarsening path is not reachable through the public tool surface in the seed-1 season, two documented helpers have no live caller, and the year-scale evidence does not exercise coarsening.**

- **Works:** `estimateGridMB`/`decideLOD` enforce the `1 → 5 → 10` ladder with a non-null warning on downgrade and accept an over-budget 10 m decision with a warning; `ensureFieldGrid` drives that decision on a live 256 MB-capped grid; `applyGridTickToState` emits a `GRID_LOD_DOWNGRADE` notice that `buildObservation` carries to the agent, and `get_grid_status` exposes degraded status and the warning through the dispatcher; `computeDirtyChunks`/`encodeDelta`/`decodeDelta` are sorted, deterministic, checksummed and bit-identical on replay; a coarsened 5 m grid replays bit-identically from a delayed delta (probe 05); persistence stores and restores `grid-chunk-delta-v1` through `encodeRecordFieldDelta`/`decodeFieldDelta`.
- **Broken for an agent:** the seed-1 season field is 17.9 MB against a 256 MB cap, no dispatchable tool accepts `maxGridMB` or a grid cell size, and fields acquired later (lease/auction) are created without `gridRef`/`zones` so `gridTickEnabled` never grids them. The persona's "size a grid past `DEFAULT_MAX_GRID_MB`" step cannot be performed through the public tool surface.
- **Advisory/dead:** `computeDirtyChunks` has zero live callers in `src/` (only tests/bench; live dirty state is the `DirtyChunks` bitset); `lodBriefingWarning` is called only by `enforceLOD`, not by the observation/briefing path; the briefing uses `decision.warning` directly.
- **Fragile:** the LOD notice is a passive notice without `enablingTool`; it is tail-sliced out when >100 notices accumulate (probe 03: 121 notices → notice dropped).
- **Not verified:** no live 365-day dispatcher year was run (see `verification.md`); the committed seed-1 reference artifact carries no LOD telemetry and 0 harvested crop lots.

## Evidence summary (pre-fix audit, 2026-12-29)

| Stage | Result | Evidence |
|---|---|---|
| 1. Orientation | partial — `get_grid_status` shows `cellM`/LOD; morning observation shows no cellM and no LOD unless a downgrade occurs | probe 01, source |
| 2. Memory estimate | pass — formula, 29-layer count and boundary correct | probe 02 |
| 3. Bounded coarsening | pass when driven — 1→5→10 only, warning non-null on degrade | probe 02 |
| 4. Warning reach | pass, with cap risk — notice reaches observation and `get_grid_status`; 100-notice cap can drop it | probe 03 |
| 5. Dirty chunks | pass as a helper; **zero live callers** in `src/` | probe 04, `rg` |
| 6. Delta determinism | pass — sorted, checksummed, deterministic | probe 04 |
| 7. Round-trip | pass — bit-identical on a coarsened 5 m grid across a delayed delta | probe 05 |
| 8. Evidence and settlement | partial — `gridQualityFactorFor` is wired; no year-scale LOD evidence; reference seed 1 is unprofitable and harvests 0 lots | probe 06, artifact |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-memory-estimate.md](02-memory-estimate.md)
- [03-bounded-coarsening.md](03-bounded-coarsening.md)
- [04-warning-reach.md](04-warning-reach.md)
- [05-dirty-chunks.md](05-dirty-chunks.md)
- [06-delta-determinism.md](06-delta-determinism.md)
- [07-round-trip.md](07-round-trip.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Read `README.md` and the non-test `lat.md` docs only (no `plans/`, no `deferred/`, no `lat.md/tests/**`, no `lat.md/.cache/**`).
- Traced every helper named by the prompt to its live callers with `rg` across `src/`, `scripts/` and `tests/` (table in `verification.md`).
- Ran six short fixed-seed (`--seed 1`) probes under `probes/` with Bun 1.5.0; probes 01/03/04/06 use the public dispatcher, 02/03/05 drive a constructed 1600 m × 1600 m field through the live `ensureFieldGrid`/`applyGridTickToState` path.
- Evidence classes: `runtime-probed` for probe results, `source-verified` for caller chains, `year-scale-reference` for the committed 365-day artifact.
