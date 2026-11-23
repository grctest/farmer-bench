# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that all layers are live, or do most sit at seed values?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke phases / state hash | 4 / `e4f7b0d0…`, no grid | `bun run farmbench smoke --seed 1` |
| Wiring suite | 17 pass / 0 fail, 8246 expects | `bun test tests/unit/engine/grid-tick-wiring.test.ts` |
| Bench synthetic layers | 3 (harness), p95 0.868ms | `bun scripts/bench/tick-bench.ts --seed 1 --ticks 40` |
| Planted year ticks | 1460 → `yearIndex:1, day:1, phase:morning` | `probe2.ts#year-planted-clock` (64.1s at cellM 10) |
| 1m Night-close parity | 1 entry over 12 ticks, `lastNightClosed` day 1/2/3, `qDay[0]=1` | `probe3.ts#identity-cellM1` |
| Coarsened LOD (10m) | 12 entries in 12 ticks, `qDay[0]=0`, `lastNightClosed` reset | `probe3.ts#identity-cellM10` |
| Live soil layers at year end | `moistureMm` only (mean 80.03, spread 3.99) | `probe2.ts#year-planted-layers` |
| Dormant soil layers | P=33.384624, K=179.849777, pH=6.5, OM=4.168521 constant; compaction/emergence/gddAccum/sprayDeposit/weedSeedbank/damage all 0 | `probe2.ts#year-planted-layers` |
| `q*` layer buffers | all six min=max=mean 0 after 1460 ticks | `probe2.ts#year-planted-layers` |
| Quality channels | `water=1, pest=1, physical=1, management=1` at ticks 365/730/1095; `nutrient=0.3`; `thermal` varies | `probe2.ts#year-planted-samples` |
| `qDay` at year end | min=max=mean exactly 1 at all four samples | `probe2.ts#year-planted-samples` |
| `get_grid_status` liveGrid keys | `[cellM, checksum, moistureMm, zoneMoistureMm]` only | `probe.ts#orientation` |
| Checksum integrity | non-moisture mutation `72709aeb→420f74e0`; tampering `runningDayQ`/`qDay`/weights not rejected | `probe.ts#checksum-probe`, `probe2.ts#checksum-scope` |

## What works

- The four-phase clock and the season horizon are real: 1460 `endPhase` transitions completed the full year and rolled to year 1/day 1. `GRID_TICKS_PER_YEAR = 1460` (`grid-tick.ts:110`) matches `DAYS_PER_CROP_YEAR × 4`.
- Grid allocation, checksum computation, snapshot round-trip, and persistence wiring are all observable and deterministic; a non-moisture layer mutation is reflected in the tool-visible checksum.
- The 1m default run genuinely advances moisture, nutrient/thermal accumulators and `lastNightClosed`, and the half-field burn divergence is covered by a passing test.

## What is broken or missing for an AI agent

- **Most of the inventory sits at seed values for the entire year.** Only moisture is written by the tick; the other 11 non-moisture soil layers and all six `q*` buffers are inert (stage 3/7). This is exactly the "most sit at seed values" outcome the prompt asks us to detect.
- **Four quality channels never carry information.** Hardcoded `1` inputs (`grid-tick.ts:497-505`) mean water/thermal/pest/management can never influence `q_day`, despite sensitivities 0.25/0.20/0.15/0.10 in `DEFAULT_SENSITIVITIES` (`kernels.ts:305-312`).
- **`q_day` cannot settle anything.** No production consumer reads `qDay`, `fieldQDay` or `qDayByZone` (stage 7), so even the two varying channels are advisory-only; the season's "quality" output is a diagnostic array, not a decision input.
- **The agent's only view is one moisture scalar.** `get_grid_status` omits the other 17 layers and all six channels; there is no per-layer or per-channel pagination, so a seeded run cannot demonstrate liveness through the public tool surface (stage 1/4).
- **LOD-downgraded runs are worse than inert — they reset.** At 10m, the allocator identity bug re-seeds every tick and Night close yields `q_day = 0` (stage 2/3/6), so the documented "1→5→10 coarsening ladder" changes the physics rather than only the resolution.

## Fix

1. Give every declared layer a real per-tick writer and consumer (stages 2–3), wire `qDayByZone` into crop quality or harvest settlement, and assert a seed-1 year leaves ≥1 non-neutral value for every layer/channel.
2. Extend `get_grid_status` with paged `layers`/`channels` sections and emit the full inventory + `lastNightClosed` so a year run is auditable via tools (stage 1).
3. Include the live quality arrays in the checksum and version-bump snapshots (stage 4); fix the coarsened-LOD reallocation bug (stage 2).
4. Until items 1–3 land, label the six `q*` layers and four pinned channels as advisory in `lat.md/spatial-realism.md#Grid truth` and `lat.md/spatial-internals.md#Cell kernels` so the docs do not claim complete layer liveness.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR:110`, `#updateDirtyChunks:385-533`, `#closeNightChunks:541-664`, `#lastGridTickStats:166`; `src/farmbench/engine/spatial/kernels.ts#DEFAULT_SENSITIVITIES:305-312`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448`; `lat.md/spatial-realism.md#Grid truth:13-17`, `lat.md/spatial-internals.md#Cell kernels:7-11`; probes `probe.ts`, `probe2.ts`, `probe3.ts`, `probe4.ts`, smoke/ticken-bench outputs (summarized in [README.md](README.md)).
