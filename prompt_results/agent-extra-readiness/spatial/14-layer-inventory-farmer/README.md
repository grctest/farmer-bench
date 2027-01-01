# Prompt: The layer-inventory farmer

Audit of FarmBench under one systems lens: whether every declared raster layer and quality channel is allocated, advanced, hashed, persisted and observable through the public tool surface. Re-derived from current source and fixed-seed `--seed 1` probes on 2026-12-29.

## Verdict

**Agent-ready.** Every finding from the audit is implemented and verified in the
current tree (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)).

- Allocation, hashing and persistence cover the full inventory: all 18 `LAYER_NAMES`, all 6 `QUALITY_CHANNELS` accumulators, both tick weights, `qDay`, and the two thermal fallback arrays are allocated, hashed and round-tripped byte-for-byte.
- Observability for an AI agent is complete: `get_grid_status.liveGrid` now publishes the declared 18-layer and 6-channel inventory (name, unit, mean/min/max, `advanced`/`seed-only` status, allocation flag), a bounded 3-cell sample via `readCell`, the per-field `fieldLiveChecksum`, `cropped`/`closeSkippedReason`/`gridQualitySettled`, and `lod.estimateLayers`/`namedLayers`/`allocatedArrays`.
- Advancement is labelled rather than silent: by contract the default tick advances 10 layers; the six `q*` rasters, `emergence01` and `weedSeedbank01` report `status: "seed-only"` unless the opt-in reserved-kernel seam runs.
- `bun run farmbench smoke --grid --seed 1` now allocates the realism grid, asserts every declared layer/channel, and reports `liveChecksum`/`fieldLiveChecksum`; `bun test tests/unit/engine/grid-tick-wiring.test.ts` passes 20/20.
- The seeded run's field (`F-001`) starts fallow and reports `cropped: false`, `closeSkippedReason: "no-live-crop"`, `gridQualitySettled: false`, so the absent `qDay` settlement is explained instead of silent.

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
- No files under `src/`, `tests/`, catalogues, config or `lat.md/` were modified during the audit pass; the follow-up implementation pass changed them as listed in [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and re-verified with the commands in [verification.md](verification.md).
