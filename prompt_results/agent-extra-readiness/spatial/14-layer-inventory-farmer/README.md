# Prompt: The layer-inventory farmer

Audit of FarmBench under one systems lens: whether every declared raster layer and quality channel is allocated, advanced, hashed, persisted and observable through the public tool surface. Re-derived from current source and fixed-seed `--seed 1` probes on 2026-12-29.

## Verdict

**Partially agent-ready.**

- Allocation, hashing and persistence cover the full inventory: all 18 `LAYER_NAMES`, all 6 `QUALITY_CHANNELS` accumulators, both tick weights, `qDay`, and the two thermal fallback arrays are allocated, hashed and round-tripped byte-for-byte.
- Observability for an AI agent is incomplete: `get_grid_status` exposes `moistureMm` plus checksums, but not the per-layer or per-channel inventory. The full inventory view (`spatialView`) exists only on the dashboard side.
- Advancement is only partial by design: the default tick closes the six running-day accumulators into `qDay`, but the six `q*` rasters, `emergence01` and `weedSeedbank01` remain at seed values unless the opt-in reserved-kernel seam is enabled.
- The seeded run's field (`F-001`) starts fallow, so a 4-phase day reports `fieldQDay: 1`, `lastNightClosed: null` and `qDayByZone: {}` until a crop is planted and reaches Night close.

## Evidence classes

- `source-verified` — file/symbol and live-caller chain checked in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` script or dispatcher run executed in this session.
- `doc-verified` — `lat.md` section checked.
- `limited` — full 365-day live dispatcher years were not re-run; see [verification.md](verification.md).

## Report contents

- [verification.md](verification.md) — commands, probes, test results and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [01-orientation.md](01-orientation.md)
- [02-allocation.md](02-allocation.md)
- [03-advancement.md](03-advancement.md)
- [04-hashing.md](04-hashing.md)
- [05-persistence.md](05-persistence.md)
- [06-lod-estimate.md](06-lod-estimate.md)
- [07-live-caller.md](07-live-caller.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- `bun run farmbench smoke --seed 1`, `bun test tests/unit/engine/grid-tick-wiring.test.ts`, `bun scripts/bench/tick-bench.ts --ticks 4 --seed 1`, and two fixed-seed `--seed 1` probe scripts were run.
- The committed seed-1 reference artifacts `realism/bench/bench.json` and `realism/baseline/2026-12-01/baseline.perf.json` were inspected for year-scale evidence.
- No files under `src/`, `tests/`, catalogues, config or `lat.md/` were modified.
